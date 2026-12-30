# @tanstack-isomorphic-form/react

## 2.0.4

### Patch Changes

- d22ff17: Accept a plain `href` in `redirectAfterAction`, as the router's own `redirect({ href })` does.
- @tanstack-isomorphic-form/core@2.0.4

## 2.0.3

### Patch Changes

- 84ccc0f: Name the encoding type `encType` in `formProps`, the name React expects for the `<form>` attribute. Spreading `formProps` no longer triggers React's invalid DOM property warning for `enctype`.
- @tanstack-isomorphic-form/core@2.0.3

## 2.0.2

### Patch Changes

- ccc5352: Redirect with `303 See Other` by default when a form action returns a redirect. The router default, `307`, made a browser without JavaScript submit the form again to the destination. Following Post/Redirect/GET, the destination is now loaded with a GET and reloading it does not resubmit. An explicit `statusCode` is kept.
- Updated dependencies [ccc5352]
  - @tanstack-isomorphic-form/core@2.0.2

## 2.0.1

### Patch Changes

- c0fd485: Fix React `redirectAfterAction` for routes with typed params, such as ids parsed to numbers. Its options are no longer constrained to the router's default `RedirectOptions`, which only accept string params and made the result collapse to a generic type that server functions rejected. `ValidateRedirectOptions` alone now checks the destination against the registered router. `RedirectAfterActionReturn` no longer constrains its type parameter.
- Updated dependencies [c0fd485]
  - @tanstack-isomorphic-form/core@2.0.1

## 2.0.0

### Major Changes

- 6b316c3: Security and reliability fixes:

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

### Patch Changes

- Updated dependencies [6b316c3]
  - @tanstack-isomorphic-form/core@2.0.0

## 1.2.0

### Minor Changes

- 560251f: Add multipart form encoding for schemas containing binary files. `createFormDataExtractor` now accepts a generated JSON Schema; use `jsonSchemaFromStandardSchema` to convert a Standard Schema first.

### Patch Changes

- Updated dependencies [560251f]
  - @tanstack-isomorphic-form/core@1.2.0

## 1.1.0

### Minor Changes

- 968a211: Validate React `redirectAfterAction` destinations against the registered router.

### Patch Changes

- Updated dependencies [968a211]
  - @tanstack-isomorphic-form/core@1.1.0

## 1.0.0

### Major Changes

- 79ab693: Rename the exported `FormActionPanic` error to `FormActionPanicError`.

### Patch Changes

- Updated dependencies [79ab693]
- Updated dependencies [79ab693]
  - @tanstack-isomorphic-form/core@1.0.0

## 0.2.2

### Patch Changes

- b863801: Allow `useIsomorphicForm(loaderData, options)` in the React package to accept hook-level `defaultValues`, using those values to seed idle form state for a specific hook instance while preserving the existing sanitizer behavior.
- Updated dependencies [b863801]
  - @tanstack-isomorphic-form/core@0.2.2

## 0.2.1

### Patch Changes

- 2eed09f: Re-export `FormState` from the React package entrypoint so consumers using form loader types in route definitions do not get non-portable inferred type errors that reference internal core package paths.
  - @tanstack-isomorphic-form/core@0.2.1

## 0.2.0

### Minor Changes

- 0b3257e: Re-export `FormActionPanic` from the React package entrypoint so consumers can import it from `@tanstack-isomorphic-form/react`.

### Patch Changes

- @tanstack-isomorphic-form/core@0.2.0

## 0.1.1

### Patch Changes

- 995eaf8: Republish the packages to refresh npm package pages with the latest README and package metadata updates.
- Updated dependencies [995eaf8]
  - @tanstack-isomorphic-form/core@0.1.1
