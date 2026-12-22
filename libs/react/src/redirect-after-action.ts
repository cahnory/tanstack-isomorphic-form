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
 * registered TanStack Router. `TOptions` stays unconstrained so the router
 * types, including parsed params such as numbers, decide what is valid.
 */
export function redirectAfterAction<const TOptions>(
  options: ValidateRedirectOptions<RegisteredRouter, TOptions>,
): RedirectAfterActionReturn<TOptions>;
export function redirectAfterAction(options: RedirectOptions) {
  // The overload has validated the options against the registered router.
  return redirectAfterActionFromCore(options);
}
