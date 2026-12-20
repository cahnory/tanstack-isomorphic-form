import type {
  FormAction,
  FormDataSchema,
  FormDataToObjectOptions,
  FormLoader,
  InferFormDataSchemaExtract,
  ValueSanitizer,
} from "@tanstack-isomorphic-form/core";

import {
  createFormDataExtractor,
  createFormLoader,
  jsonSchemaFromStandardSchema,
  jsonSchemaIncludesBinaryFile,
  readSubmittedFormData,
} from "@tanstack-isomorphic-form/core";
import { createIsomorphicFn } from "@tanstack/react-start";

import { createIsomorphicFormHook, type IsomorphicFormHook } from "./form-hook.ts";

// `@tanstack/react-start/server` must only be reached from the server branch:
// referencing it at module level pulls the SSR renderer into the client bundle.
const submittedFormDataReader = createIsomorphicFn()
  .server(async () => {
    const { getRequest } = await import("@tanstack/react-start/server");

    return readSubmittedFormData(getRequest());
  })
  .client(() => undefined);

export const createIsomorphicForm = <
  const TSchema extends FormDataSchema,
  const TActionFn extends FormAction<TSchema>,
>({
  id,
  defaultValues,
  formDataOptions,
  actionFn,
  returnedValueSanitizer,
  schema,
}: {
  /** Distinguishes the forms loaded by the same page; see the README. */
  id?: string | undefined;
  defaultValues?: InferFormDataSchemaExtract<TSchema> | undefined;
  formDataOptions?: FormDataToObjectOptions | undefined;
  schema: TSchema;
  returnedValueSanitizer?: ValueSanitizer<TSchema> | undefined;
  actionFn: TActionFn;
}): {
  loader: FormLoader<TSchema, TActionFn>;
  useIsomorphicForm: IsomorphicFormHook<TSchema, TActionFn>;
} => {
  const jsonSchema = jsonSchemaFromStandardSchema(schema);
  const formDataExtractor = createFormDataExtractor(jsonSchema, formDataOptions);

  return {
    loader: createFormLoader({
      actionFn,
      defaultValues,
      formDataExtractor,
      id,
      returnedValueSanitizer,
      schema,
      submittedFormDataReader,
    }),
    useIsomorphicForm: createIsomorphicFormHook({
      actionFn,
      enctype: jsonSchemaIncludesBinaryFile(jsonSchema)
        ? "multipart/form-data"
        : "application/x-www-form-urlencoded",
      formDataExtractor,
      returnedValueSanitizer,
      schema,
    }),
  };
};
