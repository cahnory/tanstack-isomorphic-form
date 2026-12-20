import type { ReactNode } from "react";

import {
  createIsomorphicForm,
  redirectAfterAction,
  formActionValidator,
} from "@tanstack-isomorphic-form/react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { FieldError, fieldError, Status } from "../form-ui.tsx";

const signInSchema = z.object({
  email: z.email("Invalid email"),
  password: z.string().min(8, "Password too short"),
});

const signInAction = createServerFn({ method: "POST", strict: { input: false } })
  .validator(formActionValidator(signInSchema))
  .handler(async ({ data }) => {
    if (data.password !== "correct-password") {
      return { error: `No account matches ${data.email}`, ok: false } as const;
    }

    return redirectAfterAction({ to: "/welcome" });
  });

const signInForm = createIsomorphicForm({
  actionFn: signInAction,
  // The password never goes back to the page.
  returnedValueSanitizer: ({ password: _password, ...values }) => values,
  schema: signInSchema,
});

const SignIn = (): ReactNode => {
  const { formLoaderData } = Route.useLoaderData();
  const { formProps, formState } = signInForm.useIsomorphicForm(formLoaderData);

  return (
    <form {...formProps}>
      <h1>Sign in</h1>
      <label>
        Email
        <input name="email" defaultValue={formState.values.email ?? ""} />
      </label>
      <FieldError id="email-error" message={fieldError(formState, "email")} />
      <label>
        Password
        <input name="password" type="password" defaultValue={formState.values.password ?? ""} />
      </label>
      <FieldError id="password-error" message={fieldError(formState, "password")} />
      {formState.status === "error" && formState.error.form !== undefined ? (
        <p data-testid="form-error">{String(formState.error.form)}</p>
      ) : null}
      <Status state={formState} />
      <button type="submit">Sign in</button>
    </form>
  );
};

export const Route = createFileRoute("/sign-in")({
  component: SignIn,
  loader: async (options) => ({ formLoaderData: await signInForm.loader(options) }),
});
