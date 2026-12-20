import type { StandardJSONSchemaV1 } from "@standard-schema/spec";

declare const StandardSchema: unique symbol;

export type JSONSchema<TStandardSchema extends StandardJSONSchemaV1 = any> =
  | boolean
  | ((
      | ObjectJSONSchema
      | ArrayJSONSchema
      | LeafJSONSchema
      | UnionJSONSchema
      | MultiTypeJSONSchema
    ) & {
      [StandardSchema]?: TStandardSchema;
    });

export type ObjectJSONSchema = {
  type: "object";
  properties?: Record<string, JSONSchema>;
  additionalProperties?: JSONSchema;
};

export type ArrayJSONSchema = {
  type: "array";
  items?: JSONSchema | readonly JSONSchema[];
  prefixItems?: readonly JSONSchema[];
};

export type UnionJSONSchema = {
  type?: undefined;
  oneOf?: readonly JSONSchema[];
  anyOf?: readonly JSONSchema[];
  const?: unknown;
};

type LeafJSONSchemaType = "string" | "number" | "integer" | "boolean" | "null";

type LeafJSONSchema = {
  type: LeafJSONSchemaType;
  format?: string;
};

/** A schema accepting several types, e.g. `{ type: ["string", "null"] }`. */
type MultiTypeJSONSchema = Omit<ObjectJSONSchema & ArrayJSONSchema & LeafJSONSchema, "type"> & {
  type: readonly (LeafJSONSchemaType | "object" | "array")[];
};

const leafTypes = new Set<unknown>(["string", "number", "integer", "boolean", "null"]);
const schemaTypes = new Set<unknown>([...leafTypes, "object", "array"]);

const isJsonSchema = (jsonSchema: unknown): jsonSchema is JSONSchema =>
  typeof jsonSchema === "boolean" ||
  isObjectJSONSchema(jsonSchema) ||
  isArrayJSONSchema(jsonSchema) ||
  isUnionJSONSchema(jsonSchema) ||
  isLeafJSONSchema(jsonSchema) ||
  isMultiTypeJSONSchema(jsonSchema);

const isOptionalJsonSchema = (value: unknown) => value === undefined || isJsonSchema(value);

const isJsonSchemaList = (value: unknown) =>
  value === undefined || (Array.isArray(value) && value.every(isJsonSchema));

const hasValidSubschemas = (jsonSchema: Record<string, unknown>) =>
  (jsonSchema.properties === undefined ||
    (isObject(jsonSchema.properties) &&
      Object.values(jsonSchema.properties).every(isJsonSchema))) &&
  isOptionalJsonSchema(jsonSchema.additionalProperties) &&
  (Array.isArray(jsonSchema.items)
    ? jsonSchema.items.every(isJsonSchema)
    : isOptionalJsonSchema(jsonSchema.items)) &&
  isJsonSchemaList(jsonSchema.prefixItems);

const isObjectJSONSchema = (jsonSchema: unknown): jsonSchema is ObjectJSONSchema =>
  isObject(jsonSchema) && jsonSchema.type === "object" && hasValidSubschemas(jsonSchema);

const isArrayJSONSchema = (jsonSchema: unknown): jsonSchema is ArrayJSONSchema =>
  isObject(jsonSchema) && jsonSchema.type === "array" && hasValidSubschemas(jsonSchema);

const isUnionJSONSchema = (jsonSchema: unknown): jsonSchema is UnionJSONSchema =>
  isObject(jsonSchema) &&
  jsonSchema.type === undefined &&
  isJsonSchemaList(jsonSchema.oneOf) &&
  isJsonSchemaList(jsonSchema.anyOf);

const isLeafJSONSchema = (jsonSchema: unknown): jsonSchema is LeafJSONSchema =>
  isObject(jsonSchema) && leafTypes.has(jsonSchema.type);

const isMultiTypeJSONSchema = (jsonSchema: unknown): jsonSchema is MultiTypeJSONSchema =>
  isObject(jsonSchema) &&
  Array.isArray(jsonSchema.type) &&
  jsonSchema.type.every((type) => schemaTypes.has(type)) &&
  hasValidSubschemas(jsonSchema);

const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

/**
 * Lists the alternatives of a schema: the members of `oneOf`/`anyOf`, or one
 * schema per type of a multi-type schema. Other schemas are their own only
 * alternative.
 */
export const getJSONSchemaAlternatives = (jsonSchema: JSONSchema): readonly JSONSchema[] => {
  if (typeof jsonSchema === "boolean") {
    return [jsonSchema];
  }

  if (isMultiTypeJSONSchema(jsonSchema)) {
    return jsonSchema.type.map((type) => ({ ...jsonSchema, type }));
  }

  if (isUnionJSONSchema(jsonSchema) && (jsonSchema.oneOf || jsonSchema.anyOf)) {
    return [...(jsonSchema.oneOf ?? []), ...(jsonSchema.anyOf ?? [])].flatMap(
      getJSONSchemaAlternatives,
    );
  }

  return [jsonSchema];
};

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
  const visit = (schema: JSONSchema | undefined): boolean => {
    if (schema === undefined || typeof schema === "boolean") {
      return false;
    }

    const alternatives = getJSONSchemaAlternatives(schema);

    if (alternatives.length !== 1 || alternatives[0] !== schema) {
      return alternatives.some(visit);
    }

    if ((schema as Record<string, unknown>).format === "binary") {
      return true;
    }

    if (schema.type === "object") {
      return (
        Object.values(schema.properties ?? {}).some(visit) || visit(schema.additionalProperties)
      );
    }

    if (schema.type === "array") {
      return [
        ...(Array.isArray(schema.items) ? schema.items : [schema.items]),
        ...(schema.prefixItems ?? []),
      ].some(visit);
    }

    return false;
  };

  return visit(jsonSchema);
};
