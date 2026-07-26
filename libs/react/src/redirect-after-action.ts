import type {
  RedirectOptions,
  RegisteredRouter,
  ValidateRedirectOptions,
} from "@tanstack/react-router";

import {
  type RedirectAfterActionReturn,
  redirectAfterAction as redirectAfterActionFromCore,
} from "@tanstack-isomorphic-form/core";

/**
 * Creates a form action response that redirects after completion.
 *
 * Its destination is validated against the consuming app's globally
 * registered TanStack Router.
 */
export function redirectAfterAction<const TOptions extends RedirectOptions>(
  options: ValidateRedirectOptions<RegisteredRouter, TOptions>,
): RedirectAfterActionReturn<TOptions>;
export function redirectAfterAction(options: ValidateRedirectOptions) {
  return redirectAfterActionFromCore(options);
}
