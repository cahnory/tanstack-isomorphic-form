# @tanstack-isomorphic-form/core

## 1.2.0

### Minor Changes

- 560251f: Add multipart form encoding for schemas containing binary files. `createFormDataExtractor` now accepts a generated JSON Schema; use `jsonSchemaFromStandardSchema` to convert a Standard Schema first.

## 1.1.0

### Minor Changes

- 968a211: Validate React `redirectAfterAction` destinations against the registered router.

## 1.0.0

### Major Changes

- 79ab693: Rename the exported `FormActionPanic` error to `FormActionPanicError`.

### Minor Changes

- 79ab693: Require `createFormLoader` callers to provide a submitted-form-data reader, and export `createSubmittedFormDataReader` for creating server and client readers from a request accessor.

## 0.2.2

### Patch Changes

- b863801: Allow `useIsomorphicForm(loaderData, options)` in the React package to accept hook-level `defaultValues`, using those values to seed idle form state for a specific hook instance while preserving the existing sanitizer behavior.

## 0.2.1

## 0.2.0

## 0.1.1

### Patch Changes

- 995eaf8: Republish the packages to refresh npm package pages with the latest README and package metadata updates.
