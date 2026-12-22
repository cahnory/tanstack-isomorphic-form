import { isRedirect, type RedirectOptions, redirect } from "@tanstack/router-core";

import type { FormIdentity, FormSubmission } from "./form-identity.ts";
import type { FormState } from "./form-state.ts";

import {
  type FormAction,
  FormActionPanicError,
  type InferFormActionError,
  type InferFormActionResult,
  type ValueSanitizer,
  runFormAction,
} from "./form-action.ts";
import {
  type FormDataExtractor,
  type FormDataSchema,
  type InferFormDataSchemaExtract,
} from "./form-data-extractor.ts";

export type FormLoader<TSchema extends FormDataSchema, TActionFn extends FormAction> = <
  const TActionUrl extends string,
>(
  loaderOptions: FormLoaderOptions<TActionUrl>,
  formOptions?: FormLoaderFormOptions<TSchema>,
) => FormLoaderReturn<TSchema, TActionFn, TActionUrl>;

type FormLoaderOptions<TActionUrl extends string> = { location: { publicHref: TActionUrl } };
type FormLoaderFormOptions<TSchema extends FormDataSchema> = {
  defaultValues?: InferFormDataSchemaExtract<TSchema> | undefined;
};

export type FormLoaderReturn<
  TSchema extends FormDataSchema,
  TActionFn extends FormAction,
  TActionUrl extends string,
> = Promise<{
  actionUrl: TActionUrl;
  state: FormState<
    TSchema,
    InferFormActionResult<TActionFn>,
    InferFormActionError<TActionFn> | FormActionPanicError
  >;
}>;

type SubmittedFormDataReader<
  TReturn extends FormSubmission | undefined | Promise<FormSubmission | undefined> =
    | FormSubmission
    | undefined
    | Promise<FormSubmission | undefined>,
> = () => TReturn;

export const createFormLoader =
  <const TSchema extends FormDataSchema, const TActionFn extends FormAction>({
    identity,
    defaultValues,
    formDataExtractor,
    actionFn,
    returnedValueSanitizer,
    schema,
    submittedFormDataReader,
  }: {
    /** Tells which form a native submission targets when a page loads several forms. */
    identity?: FormIdentity | undefined;
    defaultValues?: InferFormDataSchemaExtract<TSchema> | undefined;
    formDataExtractor: FormDataExtractor<TSchema>;
    schema: TSchema;
    returnedValueSanitizer?: ValueSanitizer<TSchema> | undefined;
    actionFn: TActionFn;
    submittedFormDataReader: SubmittedFormDataReader;
  }): FormLoader<TSchema, TActionFn> =>
  async <const TActionUrl extends string>(
    loaderOptions: FormLoaderOptions<TActionUrl>,
    formOptions: FormLoaderFormOptions<TSchema> = {},
  ) => {
    const { publicHref } = loaderOptions.location;

    return handleRouteLoad<TSchema, TActionFn, TActionUrl>({
      actionFn,
      actionUrl: identity?.actionUrl
        ? // The identity only decorates the current href, e.g. with a search parameter.
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion
          (identity.actionUrl(publicHref) as TActionUrl)
        : publicHref,
      defaultValues: formOptions.defaultValues ?? defaultValues,
      formDataExtractor,
      identity,
      returnedValueSanitizer,
      schema,
      submittedFormDataReader,
    });
  };

const readTargetedFormData = async (
  submittedFormDataReader: SubmittedFormDataReader,
  identity: FormIdentity | undefined,
) => {
  const submission = await submittedFormDataReader();

  if (!submission) {
    return undefined;
  }

  if (
    identity &&
    !(await identity.match({ ...submission, url: new URL(submission.request.url) }))
  ) {
    return undefined;
  }

  return submission.formData;
};

const handleRouteLoad = async <
  const TSchema extends FormDataSchema,
  const TActionFn extends FormAction,
  const TActionUrl extends string,
>({
  actionUrl,
  defaultValues,
  formDataExtractor,
  actionFn,
  identity,
  returnedValueSanitizer,
  schema,
  submittedFormDataReader,
}: {
  actionUrl: TActionUrl;
  identity: FormIdentity | undefined;
  defaultValues?: InferFormDataSchemaExtract<TSchema> | undefined;
  formDataExtractor: FormDataExtractor<TSchema>;
  actionFn: TActionFn;
  returnedValueSanitizer?: ValueSanitizer<TSchema> | undefined;
  schema: TSchema;
  submittedFormDataReader: SubmittedFormDataReader;
}): FormLoaderReturn<TSchema, TActionFn, TActionUrl> => {
  const formData = await readTargetedFormData(submittedFormDataReader, identity);

  if (!formData) {
    return {
      actionUrl,
      state: {
        status: "idle",
        values:
          returnedValueSanitizer && defaultValues
            ? returnedValueSanitizer(defaultValues)
            : (defaultValues ?? {}),
      },
    };
  }

  try {
    const actionResult = await runFormAction({
      actionFn,
      formData,
      formDataExtractor,
      returnedValueSanitizer,
      schema,
    });

    if (actionResult.redirect) {
      // Post/Redirect/GET: without JavaScript the browser must follow with a GET, while the
      // router default (307) would POST the submission again to the destination.
      throw redirect({
        ...actionResult.redirect,
        statusCode: redirectStatusCode(actionResult.redirect),
      });
    }

    return {
      actionUrl,
      state: actionResult.state,
    };
  } catch (error) {
    if (isRedirect(error)) {
      throw error;
    }

    // The loader state is serialized into the page: keep the original error on the server.
    console.error(error);

    const values = formDataExtractor(formData);

    return {
      actionUrl,
      state: {
        error: {
          form: new FormActionPanicError(),
          schema: undefined,
        },
        status: "error",
        values: returnedValueSanitizer ? returnedValueSanitizer(values) : values,
      },
    } as const;
  }
};

// Every form loader of the page reads the same request: its body can only be consumed once.
const formDataByRequest = new WeakMap<Request, Promise<FormData>>();

/**
 * Reads a native form submission from the request.
 *
 * The form data is read once per request, so that several form loaders can
 * inspect it. Cross-site submissions are ignored so that another site cannot
 * trigger the action with the visitor's cookies (CSRF). Browsers that do not
 * send `Sec-Fetch-Site` fall back to their `SameSite` cookie protection.
 */
export const readFormSubmission = async (request: Request): Promise<FormSubmission | undefined> => {
  if (request.method !== "POST" || request.headers.get("sec-fetch-site") === "cross-site") {
    return undefined;
  }

  let formData = formDataByRequest.get(request);

  if (!formData) {
    formData = request.formData();
    formDataByRequest.set(request, formData);
  }

  return { formData: await formData, request };
};

export const createSubmittedFormDataReader = (
  getRequest: () => Request,
): {
  server: SubmittedFormDataReader<Promise<FormSubmission | undefined>>;
  client: SubmittedFormDataReader<undefined>;
} => ({
  client: () => undefined,
  server: async () => readFormSubmission(getRequest()),
});

/** The explicit status of an action redirect, or 303 See Other. */
const redirectStatusCode = (options: unknown): number => {
  if (typeof options === "object" && options !== null) {
    const { code, statusCode }: Pick<RedirectOptions, "code" | "statusCode"> = options;

    return statusCode || code || 303;
  }

  return 303;
};
