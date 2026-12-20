import type { FormState } from "@tanstack-isomorphic-form/react";
import type { ReactNode } from "react";

/** Message of the first schema issue on a field, if any. */
export const fieldError = (state: FormState, field: string): string | undefined =>
  state.error?.schema?.find((issue) => issue.path?.[0] === field)?.message;

export const FieldError = ({
  id,
  message,
}: {
  id: string;
  message: string | undefined;
}): ReactNode => (message ? <p data-testid={id}>{message}</p> : null);

export const Status = ({ id = "status", state }: { id?: string; state: FormState }): ReactNode => (
  <p data-testid={id}>{state.status}</p>
);
