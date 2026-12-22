---
"@tanstack-isomorphic-form/core": patch
"@tanstack-isomorphic-form/react": patch
---

Fix React `redirectAfterAction` for routes with typed params, such as ids parsed to numbers. Its options are no longer constrained to the router's default `RedirectOptions`, which only accept string params and made the result collapse to a generic type that server functions rejected. `ValidateRedirectOptions` alone now checks the destination against the registered router. `RedirectAfterActionReturn` no longer constrains its type parameter.
