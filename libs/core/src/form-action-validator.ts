import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { FormDataToObjectOptions } from "./form-data-unfolder.ts";

import { createFormDataExtractor, type FormDataSchema } from "./form-data-extractor.ts";
import { jsonSchemaFromStandardSchema } from "./json-schema.ts";

/** Files cannot be serialized within an object: they are only accepted within `FormData`. */
type WithoutFiles<T> = T extends File
  ? never
  : T extends readonly (infer IItem)[]
    ? T extends unknown[]
      ? WithoutFiles<IItem>[]
      : readonly WithoutFiles<IItem>[]
    : T extends object
      ? { [Key in keyof T]: WithoutFiles<T[Key]> }
      : T;

/** Data accepted by a form action validated with `formActionValidator`. */
export type FormActionValidatorInput<TSchema extends FormDataSchema> =
  | FormData
  | WithoutFiles<StandardSchemaV1.InferInput<TSchema>>;

/**
 * Validates the data of a form action with the form schema.
 *
 * - `FormData`, sent by the form, is extracted like the form does, then validated.
 * - An object, when the action is called directly, is validated as is. Its type
 *   rejects files: they can only be sent within `FormData`.
 *
 * @example createServerFn({ method: "POST" }).validator(formActionValidator(schema))
 *
 * Pass the same `formDataOptions` as the form.
 */
export const formActionValidator = <const TSchema extends FormDataSchema>(
  schema: TSchema,
  formDataOptions?: FormDataToObjectOptions,
): StandardSchemaV1<FormActionValidatorInput<TSchema>, StandardSchemaV1.InferOutput<TSchema>> => {
  const extractFormData = createFormDataExtractor(
    jsonSchemaFromStandardSchema(schema),
    formDataOptions,
  );

  return {
    "~standard": {
      validate: (value) =>
        schema["~standard"].validate(value instanceof FormData ? extractFormData(value) : value),
      vendor: "tanstack-isomorphic-form",
      version: 1,
    },
  };
};
