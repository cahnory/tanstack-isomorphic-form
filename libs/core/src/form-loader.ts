import { isRedirect, redirect } from "@tanstack/router-core";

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

export type FormLoader<TSchema extends FormDataSchema, TActionFn extends FormAction<TSchema>> = <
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
  TActionFn extends FormAction<TSchema>,
  TActionUrl extends string,
> = Promise<{
  actionUrl: TActionUrl;
  state: FormState<
    TSchema,
    InferFormActionResult<TActionFn>,
    InferFormActionError<TActionFn> | FormActionPanicError
  >;
}>;

type SubmittedFormData = FormData | undefined;
type SubmittedFormDataReader<
  TReturn extends SubmittedFormData | Promise<SubmittedFormData> =
    | SubmittedFormData
    | Promise<SubmittedFormData>,
> = () => TReturn;

/** Search parameter identifying which form a native submission targets. */
export const FORM_ID_SEARCH_PARAM = "_form";

// The href only serves as a relative reference: the base origin is never exposed.
const parseHref = (href: string) => new URL(href, "http://localhost");

const getHrefFormId = (href: string) => parseHref(href).searchParams.get(FORM_ID_SEARCH_PARAM);

const setHrefFormId = <THref extends string>(href: THref, id: string): THref => {
  const url = parseHref(href);
  url.searchParams.set(FORM_ID_SEARCH_PARAM, id);

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return `${url.pathname}${url.search}${url.hash}` as THref;
};

export const createFormLoader =
  <const TSchema extends FormDataSchema, const TActionFn extends FormAction<TSchema>>({
    id,
    defaultValues,
    formDataExtractor,
    actionFn,
    returnedValueSanitizer,
    schema,
    submittedFormDataReader,
  }: {
    /**
     * Identifies the form among the forms loaded by the same page. When set, the
     * action URL carries it and only submissions targeting this form run its action.
     */
    id?: string | undefined;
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
      actionUrl: id === undefined ? publicHref : setHrefFormId(publicHref, id),
      defaultValues: formOptions.defaultValues ?? defaultValues,
      formDataExtractor,
      isSubmissionTarget: id === undefined || getHrefFormId(publicHref) === id,
      returnedValueSanitizer,
      schema,
      submittedFormDataReader,
    });
  };

const handleRouteLoad = async <
  const TSchema extends FormDataSchema,
  const TActionFn extends FormAction<TSchema>,
  const TActionUrl extends string,
>({
  actionUrl,
  defaultValues,
  formDataExtractor,
  actionFn,
  isSubmissionTarget,
  returnedValueSanitizer,
  schema,
  submittedFormDataReader,
}: {
  actionUrl: TActionUrl;
  isSubmissionTarget: boolean;
  defaultValues?: InferFormDataSchemaExtract<TSchema> | undefined;
  formDataExtractor: FormDataExtractor<TSchema>;
  actionFn: TActionFn;
  returnedValueSanitizer?: ValueSanitizer<TSchema> | undefined;
  schema: TSchema;
  submittedFormDataReader: SubmittedFormDataReader;
}): FormLoaderReturn<TSchema, TActionFn, TActionUrl> => {
  // Another form of the page was submitted: leave the request body to its loader.
  const formData = isSubmissionTarget ? await submittedFormDataReader() : undefined;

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
      throw redirect(actionResult.redirect);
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

/**
 * Reads the form data of a native form submission.
 *
 * Cross-site submissions are ignored so that another site cannot trigger the
 * action with the visitor's cookies (CSRF). Browsers that do not send
 * `Sec-Fetch-Site` fall back to their `SameSite` cookie protection.
 */
export const readSubmittedFormData = async (request: Request): Promise<FormData | undefined> => {
  if (request.method !== "POST" || request.headers.get("sec-fetch-site") === "cross-site") {
    return undefined;
  }

  return request.formData();
};

export const createSubmittedFormDataReader = (
  getRequest: () => Request,
): {
  server: SubmittedFormDataReader<Promise<FormData | undefined>>;
  client: SubmittedFormDataReader<undefined>;
} => ({
  client: () => undefined,
  server: async () => readSubmittedFormData(getRequest()),
});
