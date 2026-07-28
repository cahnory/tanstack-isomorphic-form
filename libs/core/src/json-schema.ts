import type { StandardJSONSchemaV1 } from "@standard-schema/spec";

declare const StandardSchema: unique symbol;

export type JSONSchema<TStandardSchema extends StandardJSONSchemaV1 = any> =
  | boolean
  | ObjectJSONSchema
  | ArrayJSONSchema
  | LeafJSONSchema
  | (UnionJSONSchema & {
      [StandardSchema]?: TStandardSchema;
    });

export type ObjectJSONSchema = {
  type: "object";
  properties?: Record<string, JSONSchema>;
};

export type ArrayJSONSchema = {
  type: "array";
  items?: JSONSchema | readonly JSONSchema[];
  prefixItems?: readonly JSONSchema[];
};

type UnionJSONSchema = {
  type?: undefined;
  oneOf?: readonly JSONSchema[];
  anyOf?: readonly JSONSchema[];
  const?: unknown;
};

type LeafJSONSchema = {
  type?: "string" | "number" | "integer" | "boolean" | "null";
  format?: string;
};

const isJsonSchema = (jsonSchema: unknown): jsonSchema is JSONSchema =>
  typeof jsonSchema === "boolean" ||
  isObjectJSONSchema(jsonSchema) ||
  isArrayJSONSchema(jsonSchema) ||
  isUnionJSONSchema(jsonSchema) ||
  isLeafJSONSchema(jsonSchema);

const isObjectJSONSchema = (jsonSchema: unknown): jsonSchema is ObjectJSONSchema =>
  isObject(jsonSchema) &&
  jsonSchema.type === "object" &&
  (jsonSchema.properties === undefined ||
    (isObject(jsonSchema.properties) && Object.values(jsonSchema.properties).every(isJsonSchema)));

const isArrayJSONSchema = (jsonSchema: unknown): jsonSchema is ArrayJSONSchema =>
  isObject(jsonSchema) &&
  jsonSchema.type === "array" &&
  (jsonSchema.items === undefined ||
    (Array.isArray(jsonSchema.items)
      ? jsonSchema.items.every(isJsonSchema)
      : isJsonSchema(jsonSchema.items)));

const isUnionJSONSchema = (jsonSchema: unknown): jsonSchema is UnionJSONSchema =>
  isObject(jsonSchema) &&
  jsonSchema.type === undefined &&
  (jsonSchema.oneOf === undefined ||
    (Array.isArray(jsonSchema.oneOf) && jsonSchema.oneOf.every(isJsonSchema))) &&
  (jsonSchema.anyOf === undefined ||
    (Array.isArray(jsonSchema.anyOf) && jsonSchema.anyOf.every(isJsonSchema)));

const isLeafJSONSchema = (jsonSchema: unknown): jsonSchema is LeafJSONSchema =>
  isObject(jsonSchema) &&
  (["string", "number", "integer", "boolean", "null"] as unknown[]).includes(jsonSchema.type);

const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

export const jsonSchemaFromStandardSchema = <const TStandardSchema extends StandardJSONSchemaV1>(
  schema: TStandardSchema,
  { target, ...options }: StandardJSONSchemaV1.Options = { target: "draft-2020-12" },
): JSONSchema<TStandardSchema> => {
  const jsonSchema = schema["~standard"].jsonSchema.input({ target, ...options });

  if (!isJsonSchema(jsonSchema)) {
    throw new Error("UNSUPPORTED_JSON_SCHEMA");
  }

  return jsonSchema;
};

export const jsonSchemaIncludesBinaryFile = <const TJSONSchema extends JSONSchema>(
  jsonSchema: TJSONSchema,
): boolean => {
  const visit = (schema: JSONSchema): boolean => {
    if (typeof schema === "boolean") {
      return false;
    }

    if ((schema as Record<string, unknown>).format === "binary") {
      return true;
    }

    if (schema.type === "object") {
      return Object.values(schema.properties ?? {}).some(visit);
    }

    if (schema.type === "array") {
      return [
        ...(Array.isArray(schema.items) ? schema.items : [schema.items]),
        ...(schema.prefixItems ?? []),
      ].some((item) => item !== undefined && visit(item));
    }

    if (isUnionJSONSchema(schema)) {
      return [...(schema.oneOf ?? []), ...(schema.anyOf ?? [])].some(visit);
    }

    return false;
  };

  return visit(jsonSchema);
};
