import type { RedirectOptions } from "@tanstack/router-core";

import type {
  FormDataExtractor,
  FormDataSchema,
  InferFormDataSchemaExtract,
} from "./form-data-extractor.ts";
import type { FormState } from "./form-state.ts";

type FormActionResponse<TResult = any, TError = any> =
  | { ok: true; result: TResult }
  | { ok: false; error: TError }
  | { ok: boolean };

type FormActionResponseWithRedirection<
  TResult = any,
  TError = any,
  TRedirect extends RedirectOptions = any,
> =
  | FormActionResponse<TResult, TError>
  | {
      ok: boolean;
      redirect: TRedirect;
    };

export type FormAction<
  TResult = any,
  TError = any,
  TRedirect extends RedirectOptions = any,
> = (options: {
  /**
   * The submitted form data, once its values passed the schema validation.
   * Validate it again in the action with `formActionValidator(schema)`, which
   * extracts the values like the form does and applies the schema transforms.
   */
  data: FormData;
}) => Promise<FormActionResponseWithRedirection<TResult, TError, TRedirect>>;

export class FormActionPanicError extends Error {
  override name = "FormActionPanicError";
}

export type FormActionState<
  TSchema extends FormDataSchema,
  TFormAction extends FormAction,
> = FormState<
  TSchema,
  InferFormActionResult<TFormAction>,
  InferFormActionError<TFormAction> | FormActionPanicError
>;

export type InferFormActionResult<THandler extends FormAction> = Awaited<ReturnType<THandler>> & {
  ok: true;
} extends { result: infer IResult }
  ? IResult
  : undefined;

export type InferFormActionRedirect<THandler extends FormAction> =
  Awaited<ReturnType<THandler>> extends { redirect: infer IRedirect } ? IRedirect : undefined;

export type InferFormActionError<THandler extends FormAction> = Awaited<ReturnType<THandler>> & {
  ok: false;
} extends { error: infer IError }
  ? IError
  : undefined;

/** Normalizes the values kept in the form state, e.g. to drop a password. */
export type ValueSanitizer<TSchema extends FormDataSchema> = (
  values: InferFormDataSchemaExtract<TSchema>,
) => InferFormDataSchemaExtract<TSchema>;

export const runFormAction = async <
  const TSchema extends FormDataSchema,
  const TActionFn extends FormAction,
>({
  actionFn,
  formData,
  formDataExtractor,
  returnedValueSanitizer,
  schema,
}: {
  actionFn: TActionFn;
  formData: FormData;
  formDataExtractor: FormDataExtractor<TSchema>;
  returnedValueSanitizer?: ValueSanitizer<TSchema> | undefined;
  schema: TSchema;
}): Promise<{
  state: FormState<TSchema, InferFormActionResult<TActionFn>, InferFormActionError<TActionFn>>;
  redirect: InferFormActionRedirect<TActionFn> | undefined;
}> => {
  const values = formDataExtractor(formData);
  const sanitizedValues = returnedValueSanitizer ? returnedValueSanitizer(values) : values;
  const validationResult = await schema["~standard"].validate(values);

  if (validationResult.issues) {
    return {
      redirect: undefined,
      state: {
        error: { form: undefined, schema: validationResult.issues },
        status: "error",
        values: sanitizedValues,
      },
    };
  }

  // The action validates the raw form data again: files cannot be serialized within an
  // object, and the schema output is not always a valid input (e.g. `z.stringbool()`).
  const handlerResult = await actionFn({ data: formData });

  if (handlerResult.ok) {
    return {
      redirect: "redirect" in handlerResult ? handlerResult.redirect : undefined,
      state: {
        result: "result" in handlerResult ? handlerResult.result : undefined,
        status: "success",
        values: sanitizedValues,
      },
    };
  }

  return {
    redirect: "redirect" in handlerResult ? handlerResult.redirect : undefined,
    state: {
      error: {
        form: "error" in handlerResult ? handlerResult.error : undefined,
        schema: undefined,
      },
      status: "error",
      values: sanitizedValues,
    },
  };
};

export type RedirectAfterActionReturn<T> = {
  redirect: Omit<T, "ok" | "result" | "error">;
} & {
  ok: T extends { ok: infer IOk } ? IOk : true;
  result: T & { ok?: true } extends { result: infer IResult } ? IResult : undefined;
  error: T & { ok: false } extends { error: infer IError } ? IError : undefined;
};

type RedirectAfterAction = {
  <const TRedirect extends RedirectOptions>(
    options: TRedirect,
  ): RedirectAfterActionReturn<TRedirect>;
  <const TRedirect extends RedirectOptions, TResult = any, TError = any>(
    options: TRedirect & FormActionResponse<TResult, TError>,
  ): RedirectAfterActionReturn<TRedirect & FormActionResponse<TResult, TError>>;
};

/**
 * Builds a form action response that redirects after completion, keeping an optional
 * `ok`, `result` or `error` and moving the router options into `redirect`.
 *
 * The form loader answers a native submission with a `303 See Other` by default, so the
 * browser loads the destination with a GET (Post/Redirect/GET) instead of submitting the
 * form again to it. An explicit `statusCode` is kept.
 */
export const redirectAfterAction: RedirectAfterAction = <
  const TOptions extends RedirectOptions | (RedirectOptions & FormActionResponse),
>(
  options: TOptions,
) => {
  if (!("ok" in options)) {
    return {
      error: undefined,
      ok: true,
      redirect: options,
      result: undefined,
    };
  }

  if ("error" in options) {
    const { error, ok, ...redirect } = options;

    return {
      error,
      ok,
      redirect,
      result: undefined,
    };
  }

  if ("result" in options) {
    const { ok, result, ...redirect } = options;

    return {
      error: undefined,
      ok,
      redirect,
      result,
    };
  }

  const { ok, ...redirect } = options;

  return {
    error: undefined,
    ok,
    redirect,
    result: undefined,
  };
};
