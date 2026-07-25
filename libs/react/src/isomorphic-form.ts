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
  createSubmittedFormDataReader,
} from "@tanstack-isomorphic-form/core";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { createIsomorphicFormHook, type IsomorphicFormHook } from "./form-hook.ts";

const formDataReader = createSubmittedFormDataReader(getRequest);
const submittedFormDataReader = createIsomorphicFn()
  .server(formDataReader.server)
  .client(formDataReader.client);

export const createIsomorphicForm = <
  const TSchema extends FormDataSchema,
  const TActionFn extends FormAction<TSchema>,
>({
  defaultValues,
  formDataOptions,
  actionFn,
  returnedValueSanitizer,
  schema,
}: {
  defaultValues?: InferFormDataSchemaExtract<TSchema> | undefined;
  formDataOptions?: FormDataToObjectOptions | undefined;
  schema: TSchema;
  returnedValueSanitizer?: ValueSanitizer<TSchema> | undefined;
  actionFn: TActionFn;
}): {
  loader: FormLoader<TSchema, TActionFn>;
  useIsomorphicForm: IsomorphicFormHook<TSchema, TActionFn>;
} => {
  const formDataExtractor = createFormDataExtractor(schema, formDataOptions);

  return {
    loader: createFormLoader({
      actionFn,
      defaultValues,
      formDataExtractor,
      returnedValueSanitizer,
      schema,
      submittedFormDataReader,
    }),
    useIsomorphicForm: createIsomorphicFormHook({
      actionFn,
      formDataExtractor,
      returnedValueSanitizer,
      schema,
    }),
  };
};
