import {
  type FormAction,
  FormActionPanicError,
  type FormActionState,
  type InferFormActionError,
  type InferFormActionResult,
  type ValueSanitizer,
  runFormAction,
  type InferFormDataSchemaExtract,
  type FormDataExtractor,
  type FormDataSchema,
  type FormLoaderReturn,
} from "@tanstack-isomorphic-form/core";
import { isRedirect, useNavigate } from "@tanstack/react-router";
import { type SubmitEvent, useRef, useState } from "react";

export type IsomorphicFormHook<
  TSchema extends FormDataSchema,
  TActionFn extends FormAction<TSchema>,
> = <const TActionUrl extends string>(
  formLoaderData: Awaited<FormLoaderReturn<TSchema, TActionFn, TActionUrl>>,
  options?: IsomorphicFormHookOptions<TSchema, TActionFn>,
) => IsomorphicFormHookReturn<TSchema, TActionFn, TActionUrl>;

type IsomorphicFormHookEnctype = "application/x-www-form-urlencoded" | "multipart/form-data";

type IsomorphicFormHookReturn<
  TSchema extends FormDataSchema,
  TActionFn extends FormAction<TSchema>,
  TActionUrl extends string,
> = {
  formProps: {
    action: TActionUrl;
    enctype?: IsomorphicFormHookEnctype | undefined;
    method: "post";
    onSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<void>;
  };
  formState: FormActionState<TSchema, TActionFn>;
};

type IsomorphicFormHookOptions<
  TSchema extends FormDataSchema,
  TActionFn extends FormAction<TSchema>,
> = {
  defaultValues?: InferFormDataSchemaExtract<TSchema> | undefined;
  onError?: ((error: InferFormActionError<TActionFn> | FormActionPanicError) => void) | undefined;
  onSuccess?: ((result: InferFormActionResult<TActionFn>) => void) | undefined;
};

export const createIsomorphicFormHook =
  <const TSchema extends FormDataSchema, const TActionFn extends FormAction<TSchema>>({
    formDataExtractor,
    actionFn,
    returnedValueSanitizer,
    schema,
    enctype,
  }: {
    formDataExtractor: FormDataExtractor<TSchema>;
    schema: TSchema;
    returnedValueSanitizer?: ValueSanitizer<TSchema> | undefined;
    actionFn: TActionFn;
    enctype?: IsomorphicFormHookEnctype;
  }): IsomorphicFormHook<TSchema, TActionFn> =>
  <const TActionUrl extends string>(
    { actionUrl, state }: Awaited<FormLoaderReturn<TSchema, TActionFn, TActionUrl>>,
    { defaultValues, onError, onSuccess }: IsomorphicFormHookOptions<TSchema, TActionFn> = {},
  ) =>
    useIsomorphicForm({
      actionFn,
      actionUrl,
      defaultValues,
      enctype,
      formDataExtractor,
      onError,
      onSuccess,
      returnedValueSanitizer,
      schema,
      state,
    });

const useIsomorphicForm = <
  const TSchema extends FormDataSchema,
  const TActionFn extends FormAction<TSchema>,
  const TActionUrl extends string,
>({
  actionFn,
  actionUrl,
  defaultValues,
  enctype,
  formDataExtractor,
  onError,
  onSuccess,
  returnedValueSanitizer,
  schema,
  state,
}: {
  actionFn: TActionFn;
  actionUrl: TActionUrl;
  defaultValues?: InferFormDataSchemaExtract<TSchema> | undefined;
  enctype?: IsomorphicFormHookEnctype | undefined;
  formDataExtractor: FormDataExtractor<TSchema>;
  onError?:
    | ((error: InferFormActionError<TActionFn> | FormActionPanicError) => void | Promise<void>)
    | undefined;
  onSuccess?: ((result: InferFormActionResult<TActionFn>) => void | Promise<void>) | undefined;
  returnedValueSanitizer?: ValueSanitizer<TSchema> | undefined;
  schema: TSchema;
  state: FormActionState<TSchema, TActionFn>;
}): IsomorphicFormHookReturn<TSchema, TActionFn, TActionUrl> => {
  const navigate = useNavigate();
  const getInitialState = (): FormActionState<TSchema, TActionFn> =>
    state.status === "idle" && defaultValues
      ? {
          ...state,
          values: returnedValueSanitizer ? returnedValueSanitizer(defaultValues) : defaultValues,
        }
      : state;
  const [formState, setFormState] = useState(getInitialState);
  const [loaderData, setLoaderData] = useState({ actionUrl, state });
  const submitRef = useRef(false);

  // New loader data replaces the form state when it carries a native submission result,
  // or when the page changed (e.g. another route param). An idle reload of the same page
  // (e.g. `router.invalidate()` after an enhanced submission) keeps the current state.
  if (loaderData.state !== state) {
    setLoaderData({ actionUrl, state });

    if (state.status !== "idle" || loaderData.actionUrl !== actionUrl) {
      setFormState(getInitialState());
    }
  }

  const submit = async (formData: FormData) => {
    let values: InferFormDataSchemaExtract<TSchema> = {};

    try {
      const extractedValues = formDataExtractor(formData);
      values = returnedValueSanitizer ? returnedValueSanitizer(extractedValues) : extractedValues;
      setFormState({ status: "pending", values });

      return await runFormAction({
        actionFn,
        formData,
        formDataExtractor,
        returnedValueSanitizer,
        schema,
      });
    } catch (error) {
      if (isRedirect(error)) {
        return {
          redirect: error.options,
          state: { status: "idle", values } satisfies FormActionState<TSchema, TActionFn>,
        };
      }

      return {
        redirect: undefined,
        state: {
          error: {
            form: new FormActionPanicError(error instanceof Error ? error.message : undefined, {
              cause: error,
            }),
            schema: undefined,
          },
          status: "error",
          values,
        } satisfies FormActionState<TSchema, TActionFn>,
      };
    }
  };

  const onSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitRef.current) {
      return;
    }

    submitRef.current = true;

    try {
      const outcome = await submit(new FormData(event.currentTarget, event.nativeEvent.submitter));
      setFormState(outcome.state);

      // Callbacks run outside of the action error handling: their own errors are not
      // reported as a failed submission.
      if (outcome.state.status === "success") {
        await onSuccess?.(outcome.state.result);
      } else if (outcome.state.status === "error" && outcome.state.error.schema === undefined) {
        await onError?.(outcome.state.error.form);
      }

      if (outcome.redirect) {
        await navigate(outcome.redirect);
      }
    } finally {
      submitRef.current = false;
    }
  };

  return {
    formProps: {
      action: actionUrl,
      enctype,
      method: "post",
      onSubmit,
    },
    formState,
  };
};
