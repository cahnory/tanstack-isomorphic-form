---
"@tanstack-isomorphic-form/core": major
"@tanstack-isomorphic-form/react": major
---

Security and reliability fixes:

- Ignore form field names containing `__proto__`, `constructor` or `prototype` to prevent prototype pollution.
- Ignore cross-site native submissions (`Sec-Fetch-Site: cross-site`) to mitigate CSRF.
- Stop sending server error messages and causes to the client when a form action panics during the loader; the error is logged on the server instead.
- Apply `returnedValueSanitizer` to the values of panic and pending states.
- Fix array index parsing (`items[0]`, `items[]`) which produced nested empty-key objects.
- Add an optional `identity` option so several forms can be loaded by the same page: a native submission only runs the action of the targeted form. Strategies are pluggable (`searchParamIdentity`, `fieldIdentity` or a custom `match`), and the request body is now read once per request.
- Add `readFormSubmission`. `createSubmittedFormDataReader` now resolves to `{ formData, request }` instead of the form data alone.
- Replace `RegExp.escape` with a local helper for older browsers.
- React: no longer pull `@tanstack/react-start/server` into the client bundle, which prevented hydration.
- React: allow submitting the form again after a completed submission.
- **Breaking:** `actionFn` now receives the submitted `FormData`, with or without JavaScript. Validate it with the new `formActionValidator(schema)`, which extracts the values like the form does, and add `strict: { input: false }` to the server function:

  ```ts
  createServerFn({ method: "POST", strict: { input: false } }).validator(
    formActionValidator(schema),
  );
  ```

  This makes file uploads work with JavaScript (TanStack Start cannot serialize a `File` nested in an object) and keeps schema transforms such as `z.stringbool()` working. The server function can still be called directly with an object; its type only accepts files within `FormData`.

- **Breaking:** `FormAction` no longer takes the schema as first type parameter.
- React: sync the form state with new loader data when it carries a native submission result or when the page changed (e.g. another route param).
- React: errors thrown by `onSuccess`/`onError` are no longer reported as a failed submission.
- Type `File` fields as `File` in the extracted form values.
- Declare the supported Node.js versions (`>=20`, for the global `File`).
- Make `returnedValueSanitizer` implementable: its type no longer requires returning a caller-chosen generic type.
