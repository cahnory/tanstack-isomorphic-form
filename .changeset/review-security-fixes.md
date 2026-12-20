---
"@tanstack-isomorphic-form/core": minor
"@tanstack-isomorphic-form/react": minor
---

Security and reliability fixes:

- Ignore form field names containing `__proto__`, `constructor` or `prototype` to prevent prototype pollution.
- Ignore cross-site native submissions (`Sec-Fetch-Site: cross-site`) to mitigate CSRF; expose `readSubmittedFormData`.
- Stop sending server error messages and causes to the client when a form action panics during the loader; the error is logged on the server instead.
- Apply `returnedValueSanitizer` to the values of panic and pending states.
- Fix array index parsing (`items[0]`, `items[]`) which produced nested empty-key objects.
- Add an optional `id` option so several forms can be loaded by the same page: a native submission only runs the action of the targeted form (`?_form=<id>`).
- Replace `RegExp.escape` with a local helper for older browsers.
- React: no longer pull `@tanstack/react-start/server` into the client bundle, which prevented hydration.
- React: allow submitting the form again after a completed submission.
