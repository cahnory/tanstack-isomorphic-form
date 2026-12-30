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
 * A destination given as a plain `href` rather than a route: the router does not type it, as
 * with its own `redirect({ href })`.
 */
type HrefRedirectOptions = { href: string; to?: undefined };

/**
 * Creates a form action response that redirects after completion.
 *
 * A `to` destination is validated against the consuming app's globally
 * registered TanStack Router. `TOptions` stays unconstrained so the router
 * types, including parsed params such as numbers, decide what is valid.
 * A plain `href`, such as an external URL, is accepted as is.
 *
 * The form loader answers a native submission with a `303 See Other` by default, so the
 * browser loads the destination with a GET (Post/Redirect/GET) instead of submitting the
 * form again to it. An explicit `statusCode` is kept.
 */
export function redirectAfterAction<const TOptions extends HrefRedirectOptions>(
  options: TOptions & Omit<RedirectOptions, "to">,
): RedirectAfterActionReturn<TOptions>;
// Last, so that a mistyped route reports the router error.
export function redirectAfterAction<const TOptions>(
  options: ValidateRedirectOptions<RegisteredRouter, TOptions>,
): RedirectAfterActionReturn<TOptions>;
export function redirectAfterAction(options: RedirectOptions) {
  // The overloads have validated the options against the registered router.
  return redirectAfterActionFromCore(options);
}
