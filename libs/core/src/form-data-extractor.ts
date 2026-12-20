import type { StandardJSONSchemaV1, StandardSchemaV1 } from "@standard-schema/spec";

import {
  type FormDataToObjectOptions,
  type UnfoldFormData,
  type UnfoldFormDataValue,
  unfoldFormData,
} from "./form-data-unfolder.ts";
import {
  type ArrayJSONSchema,
  getJSONSchemaAlternatives,
  type JSONSchema,
  type ObjectJSONSchema,
} from "./json-schema.ts";

type FormDataExtractValue = FormDataEntryValue | readonly FormDataExtractValue[] | FormDataExtract;

type FormDataExtract = {
  [Key: string]: FormDataExtractValue;
};

export type FormDataSchema<
  Input extends Record<string, unknown> = Record<string, unknown>,
  Output = Input,
> = StandardJSONSchemaV1<Input, Output> & StandardSchemaV1<Input, Output>;

export type InferFormDataSchemaExtract<TSchema extends FormDataSchema> =
  InferFormDataSchemaInputExtract<StandardJSONSchemaV1.InferInput<TSchema>>;

type InferFormDataSchemaInputExtract<T extends Record<string, unknown> | readonly unknown[]> = {
  [Key in keyof T]?: T[Key] extends readonly unknown[] | Record<string, unknown>
    ? InferFormDataSchemaInputExtract<T[Key]>
    : string | (null & T[Key]) | (number & T[Key]) | (File & T[Key]);
};

export type FormDataExtractor<TSchema extends FormDataSchema = FormDataSchema> = (
  formData: FormData,
) => InferFormDataSchemaExtract<TSchema>;

const isFormDataObject = (value: UnfoldFormDataValue): value is UnfoldFormData =>
  typeof value === "object" && !Array.isArray(value) && !(value instanceof File);

const isObjectJSONSchema = (schema: JSONSchema): schema is ObjectJSONSchema =>
  typeof schema === "object" && schema.type === "object";

const isArrayJSONSchema = (schema: JSONSchema): schema is ArrayJSONSchema =>
  typeof schema === "object" && schema.type === "array";

const isNullJSONSchema = (schema: JSONSchema) =>
  typeof schema === "object" && schema.type === "null";

export const createFormDataExtractor = <const TSchema extends FormDataSchema>(
  jsonSchema: JSONSchema<TSchema>,
  options?: FormDataToObjectOptions,
): FormDataExtractor<TSchema> => {
  const rootAlternatives = getJSONSchemaAlternatives(jsonSchema);

  // The form data is always an object: accept an object schema or a union of object schemas.
  if (rootAlternatives.length === 0 || !rootAlternatives.every(isObjectJSONSchema)) {
    throw new Error("EXPECTED_OBJECT_JSON_SCHEMA");
  }

  return (formData: FormData) =>
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    (extractFormDataValue(unfoldFormData(formData, options), jsonSchema) ??
      {}) as InferFormDataSchemaExtract<TSchema>;
};

const extractFormDataValue = (
  formDataValue: UnfoldFormDataValue | undefined,
  jsonSchema: JSONSchema,
): FormDataExtractValue | undefined => {
  if (formDataValue === undefined) {
    return undefined;
  }

  // A form field cannot be null: `null` alternatives never describe the submitted value.
  const alternatives = getJSONSchemaAlternatives(jsonSchema).filter(
    (alternative) => !isNullJSONSchema(alternative),
  );
  const objectSchemas = alternatives.filter(isObjectJSONSchema);
  const arraySchemas = alternatives.filter(isArrayJSONSchema);
  const acceptsOtherTypes = alternatives.length > objectSchemas.length + arraySchemas.length;

  if (isFormDataObject(formDataValue) && objectSchemas.length > 0) {
    return mergeFormDataObjects(
      objectSchemas.map((objectSchema) => extractFormDataObject(formDataValue, objectSchema)),
    );
  }

  const [arraySchema] = arraySchemas;

  // A single field is a one-item array when the schema only accepts arrays.
  if (arraySchema && (Array.isArray(formDataValue) || !acceptsOtherTypes)) {
    if (Array.isArray(formDataValue)) {
      return extractFormDataArray(formDataValue, arraySchema);
    }

    return extractFormDataArray(
      isFormDataObject(formDataValue) ? Object.values(formDataValue) : [formDataValue],
      arraySchema,
    );
  }

  if (objectSchemas.length > 0 && !acceptsOtherTypes) {
    return undefined;
  }

  return formDataValue;
};

const mergeFormDataObjects = (objects: (FormDataExtract | undefined)[]) => {
  const result: FormDataExtract = Object.assign({}, ...objects);

  return Object.keys(result).length > 0 ? result : undefined;
};

const extractFormDataObject = (formDataObject: UnfoldFormData, jsonSchema: ObjectJSONSchema) => {
  const result: FormDataExtract = {};
  const properties = jsonSchema.properties ?? {};

  const extractProperty = (key: string, schema: JSONSchema) => {
    const value = extractFormDataValue(formDataObject[key], schema);
    if (value !== undefined) {
      result[key] = value;
    }
  };

  Object.entries(properties).forEach(([key, schema]) => extractProperty(key, schema));

  // Records (`additionalProperties` schema) accept any other key.
  const { additionalProperties } = jsonSchema;
  if (typeof additionalProperties === "object") {
    Object.keys(formDataObject)
      .filter((key) => !Object.hasOwn(properties, key))
      .forEach((key) => extractProperty(key, additionalProperties));
  }

  return Object.keys(result).length > 0 ? result : undefined;
};

const extractFormDataArray = (
  formDataArray: UnfoldFormDataValue[],
  jsonSchema: ArrayJSONSchema,
) => {
  const result: FormDataExtractValue[] = [];

  if (jsonSchema.items || jsonSchema.prefixItems) {
    formDataArray.forEach((item, index) => {
      const itemSchema =
        jsonSchema.prefixItems?.[index] ??
        (Array.isArray(jsonSchema.items) ? jsonSchema.items?.[index] : jsonSchema.items);

      result.push(itemSchema ? (extractFormDataValue(item, itemSchema) ?? item) : item);
    });
  }

  return result.length > 0 ? result : undefined;
};
