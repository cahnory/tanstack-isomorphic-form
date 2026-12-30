// Type-level checks for `redirectAfterAction`, run by `tsc --noEmit`.
import { redirectAfterAction } from "@tanstack-isomorphic-form/react";
import { createServerFn } from "@tanstack/react-start";

// A route whose params parse to numbers takes them as numbers, and the
// result stays a valid server function return value.
export const redirectToItem = createServerFn({ method: "POST" }).handler(async () =>
  redirectAfterAction({ params: { itemId: 1 }, to: "/items/$itemId" }),
);

export const redirectWithError = redirectAfterAction({
  error: "Not saved",
  ok: false,
  params: { itemId: 1 },
  to: "/items/$itemId",
});

// @ts-expect-error The id parses to a number, not a string.
redirectAfterAction({ params: { itemId: "1" }, to: "/items/$itemId" });

// @ts-expect-error The route does not exist.
redirectAfterAction({ to: "/missing" });

// An explicit status code is accepted alongside typed params.
export const redirectWithStatus = redirectAfterAction({
  params: { itemId: 1 },
  statusCode: 302,
  to: "/items/$itemId",
});

// A plain href is accepted as is, as with the router's own `redirect({ href })`.
export const redirectToHref = createServerFn({ method: "POST" }).handler(async () =>
  redirectAfterAction({ href: "https://example.com/done" }),
);

export const redirectToHrefWithError = redirectAfterAction({
  error: "Not saved",
  href: "/welcome?saved=0",
  ok: false,
  statusCode: 302,
});

// @ts-expect-error A route given alongside an href is still validated.
redirectAfterAction({ href: "/welcome", to: "/missing" });
