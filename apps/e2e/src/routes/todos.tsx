import {
  createIsomorphicForm,
  FormActionPanicError,
  formActionValidator,
} from "@tanstack-isomorphic-form/react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { type ReactNode, useState } from "react";
import { z } from "zod";

import { FieldError, fieldError, Status } from "../form-ui.tsx";

const todoSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  // A checkbox: "on" when checked, missing otherwise.
  urgent: z.stringbool().optional(),
});

let createdCount = 0;

const createTodoAction = createServerFn({ method: "POST", strict: { input: false } })
  .validator(formActionValidator(todoSchema))
  .handler(async ({ data }) => {
    if (data.title === "panic") {
      throw new Error("SECRET_DATABASE_MESSAGE");
    }

    if (data.title === "reject") {
      return { error: "Title rejected", ok: false } as const;
    }

    createdCount += 1;

    return {
      ok: true,
      result: { count: createdCount, title: data.title, urgent: data.urgent === true },
    } as const;
  });

const todoForm = createIsomorphicForm({ actionFn: createTodoAction, schema: todoSchema });

const Todos = (): ReactNode => {
  const { formLoaderData } = Route.useLoaderData();
  const { formProps, formState } = todoForm.useIsomorphicForm(formLoaderData);
  const [directResult, setDirectResult] = useState<string>();

  // The same server function, called directly with an object instead of the form data.
  const addDirectly = async () => {
    const response = await createTodoAction({ data: { title: "Direct call", urgent: "true" } });
    setDirectResult(response.ok ? `Created ${response.result.title}` : "error");
  };

  return (
    <form {...formProps}>
      <h1>Todos</h1>
      <label>
        Title
        <input name="title" defaultValue={formState.values.title ?? ""} />
      </label>
      <FieldError id="title-error" message={fieldError(formState, "title")} />
      <label>
        <input name="urgent" type="checkbox" defaultChecked={formState.values.urgent === "on"} />
        Urgent
      </label>
      {formState.status === "success" ? (
        <p data-testid="result">
          Created {formState.result.title}
          {formState.result.urgent ? " (urgent)" : ""} #{formState.result.count}
        </p>
      ) : null}
      {formState.status === "error" && formState.error.form instanceof FormActionPanicError ? (
        <p data-testid="panic">Something went wrong. {formState.error.form.message}</p>
      ) : null}
      {formState.status === "error" &&
      formState.error.form !== undefined &&
      !(formState.error.form instanceof FormActionPanicError) ? (
        <p data-testid="form-error">{formState.error.form}</p>
      ) : null}
      <Status state={formState} />
      <button type="submit">Add</button>
      <button type="button" onClick={addDirectly}>
        Add directly
      </button>
      {directResult ? <p data-testid="direct-result">{directResult}</p> : null}
    </form>
  );
};

export const Route = createFileRoute("/todos")({
  component: Todos,
  loader: async (options) => ({ formLoaderData: await todoForm.loader(options) }),
});
