import type { ReactNode } from "react";

import { createIsomorphicForm } from "@tanstack-isomorphic-form/react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { Status } from "../form-ui.tsx";

const uploadSchema = z.object({ document: z.file() });

const uploadAction = createServerFn({ method: "POST" })
  .validator(uploadSchema)
  .handler(async ({ data }) => ({
    ok: true,
    result: { content: await data.document.text(), name: data.document.name },
  }));

const uploadForm = createIsomorphicForm({
  actionFn: uploadAction,
  // Files cannot be serialized back into the page.
  returnedValueSanitizer: () => ({}),
  schema: uploadSchema,
});

const Upload = (): ReactNode => {
  const { formLoaderData } = Route.useLoaderData();
  const { formProps, formState } = uploadForm.useIsomorphicForm(formLoaderData);

  return (
    <form {...formProps}>
      <h1>Upload</h1>
      <input name="document" type="file" />
      {formState.status === "success" ? (
        <p data-testid="result">
          {formState.result.name}: {formState.result.content}
        </p>
      ) : null}
      {formState.status === "error" ? (
        <p data-testid="error">
          {formState.error.schema
            ? formState.error.schema.map((issue) => issue.message).join(", ")
            : String(formState.error.form)}
        </p>
      ) : null}
      <Status state={formState} />
      <button type="submit">Upload</button>
    </form>
  );
};

export const Route = createFileRoute("/upload")({
  component: Upload,
  loader: async (options) => ({ formLoaderData: await uploadForm.loader(options) }),
});
