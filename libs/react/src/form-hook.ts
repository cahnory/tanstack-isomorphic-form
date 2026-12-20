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
  const [formState, setFormState] = useState(
    state.status === "idle" && defaultValues
      ? {
          ...state,
          values: returnedValueSanitizer ? returnedValueSanitizer(defaultValues) : defaultValues,
        }
      : state,
  );
  const submitRef = useRef(false);

  const onSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitRef.current) {
      return;
    }

    submitRef.current = true;
    const formData = new FormData(event.currentTarget, event.nativeEvent.submitter);
    let values: InferFormDataSchemaExtract<TSchema> = {};

    try {
      const extractedValues = formDataExtractor(formData);
      values = returnedValueSanitizer ? returnedValueSanitizer(extractedValues) : extractedValues;
      setFormState({ status: "pending", values });

      const actionResult = await runFormAction({
        actionFn,
        formData,
        formDataExtractor,
        returnedValueSanitizer,
        schema,
      });

      setFormState(actionResult.state);

      if (actionResult.state.status === "success") {
        await onSuccess?.(actionResult.state.result);
      } else if (
        actionResult.state.status === "error" &&
        actionResult.state.error.schema === undefined
      ) {
        await onError?.(actionResult.state.error.form);
      }

      if (actionResult.redirect) {
        await navigate(actionResult.redirect);
        return;
      }
    } catch (error) {
      if (isRedirect(error)) {
        return navigate(error.options);
      }

      const panic = new FormActionPanicError(error instanceof Error ? error.message : undefined, {
        cause: error,
      });

      setFormState({
        error: {
          form: panic,
          schema: undefined,
        },
        status: "error",
        values,
      });
      await onError?.(panic);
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
