# `@tanstack-isomorphic-form/react` <!-- omit in toc -->

Progressively enhanced forms for `@tanstack/react-start`.

## Table of Contents <!-- omit in toc -->

- [Installation](#installation)
- [Exports](#exports)
- [Example](#example)
  - [1. Create the server action and form](#1-create-the-server-action-and-form)
  - [2. Use the loader in a React Start route](#2-use-the-loader-in-a-react-start-route)
  - [Example Notes](#example-notes)
- [API](#api)
  - [`createIsomorphicForm(options)`](#createisomorphicformoptions)
  - [`redirectAfterAction(options)`](#redirectafteractionoptions)
  - [`FormActionPanicError`](#formactionpanicerror)
  - [Options](#options)
  - [Several forms on the same page](#several-forms-on-the-same-page)
  - [`useIsomorphicForm(loaderData, options?)`](#useisomorphicformloaderdata-options)
  - [`formState`](#formstate)
- [Form Field Naming](#form-field-naming)
- [Error Handling](#error-handling)
- [Repository](#repository)
- [License](#license)

## Installation

```bash
pnpm add @tanstack-isomorphic-form/react
```

## Exports

- `createIsomorphicForm`
- `redirectAfterAction`
- `FormActionPanicError`

## Example

The example below shows the full flow for a simple todo creation form in `@tanstack/react-start`.

### 1. Create the server action and form

```ts
// src/features/todos/todos.form.ts
import { createIsomorphicForm, formActionValidator } from "@tanstack-isomorphic-form/react";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { createTodo } from "./todos.service.ts";

const todoSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120, "Title is too long"),
});

const createTodoAction = createServerFn({ method: "POST", strict: { input: false } })
  .validator(formActionValidator(todoSchema))
  .handler(async ({ data }) => {
    try {
      return {
        ok: true,
        result: await createTodo(data),
      };
    } catch {
      return {
        ok: false,
        error: "Unable to save the todo. Retry later.",
      };
    }
  });

export const createTodoForm = createIsomorphicForm({
  schema: todoSchema,
  actionFn: createTodoAction,
});
```

### 2. Use the loader in a React Start route

```tsx
// src/routes/todos.tsx
import { createFileRoute } from "@tanstack/react-router";

import { createTodoForm } from "../features/todos/todos.form.ts";

export const Route = createFileRoute("/todos")({
  loader: async (loaderOptions) => ({
    formLoaderData: await createTodoForm.loader(loaderOptions),
  }),
  component: CreateTodoPage,
});

function CreateTodoPage() {
  const { formLoaderData } = Route.useLoaderData();
  const { formProps, formState } = createTodoForm.useIsomorphicForm(formLoaderData);

  const titleError =
    formState.error?.schema?.find((issue) => issue.path?.[0] === "title")?.message ?? null;

  return (
    <main>
      <h1>Add a todo</h1>

      <form {...formProps}>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          name="title"
          defaultValue={formState.values.title ?? ""}
          placeholder="Buy milk"
        />

        {titleError ? <p>{titleError}</p> : null}

        {formState.status === "error" && formState.error?.form ? (
          <p>{String(formState.error.form)}</p>
        ) : null}

        {formState.status === "success" ? <p>Todo created successfully.</p> : null}

        <button type="submit" disabled={formState.status === "pending"}>
          {formState.status === "pending" ? "Saving..." : "Add todo"}
        </button>
      </form>
    </main>
  );
}
```

### Example Notes

- `zod` is used for the schema authoring experience.
- In a React Start app, `actionFn` should be a `createServerFn` validated with `formActionValidator(schema)`. The form sends it the submitted `FormData` (files included), which `formActionValidator` extracts and validates with the schema, so the handler receives the schema output. The same server function can also be called directly with an object (`createTodoAction({ data: { title: "Buy milk" } })`); files are only accepted within `FormData`.
- `strict: { input: false }` is required: TanStack Start's strict input check only accepts an input that is exactly `FormData`, not `FormData` or an object. The input type still comes from the schema.
- The same form works as a regular HTML form without JavaScript and as an enhanced form when JavaScript is available.
- The schema contract is based on `StandardSchemaV1` plus `StandardJSONSchemaV1`.

## API

### `createIsomorphicForm(options)`

Creates a form definition and returns:

- `loader`: reads the request, runs validation and the action on `POST`, and returns a typed form state
- `useIsomorphicForm`: turns loader data into `formProps` and reactive `formState`

When the schema contains a binary file field, `formProps` automatically sets `encType` to `multipart/form-data`; other forms use `application/x-www-form-urlencoded`.

### `redirectAfterAction(options)`

Creates a form action response that redirects after completion while preserving the
form action result shape. Its destination is validated at compile time against your
app's globally registered TanStack Router.

```ts
return redirectAfterAction({ to: "/todos" });
```

A plain `href`, such as an external URL, is also accepted. As with the router's own
`redirect({ href })`, it is not checked against your routes:

```ts
return redirectAfterAction({ href: "https://example.com/thanks" });
```

Without JavaScript, the form loader answers the submission with a `303 See Other` redirect by
default, so the browser loads the destination with a GET and reloading it does not submit the
form again. Pass `statusCode` to use another status.

### `FormActionPanicError`

Represents an unexpected exception thrown while running the form action or loader flow.

### Options

- `schema`: required form schema
- `actionFn`: a React Start server function, typically `createServerFn({ method: "POST" })`, validated with `formActionValidator(schema)`: it receives the submitted `FormData` as `data`
- `defaultValues`: optional initial values
- `identity`: optional, tells which form a native submission targets when a page loads several forms (see below)
- `formDataOptions`: optional parsing delimiters for nested keys
- `returnedValueSanitizer`: optional function to normalize values stored in `formState`

### Several forms on the same page

Without JavaScript, a form posts to its route, and every form loader of the page (in that route or in its parent routes) reads the same request.
Give each form an `identity` so that only the targeted form runs its action; the others stay `idle`.
Without `identity`, a form loader handles any `POST` request.

```ts
import { fieldIdentity, searchParamIdentity } from "@tanstack-isomorphic-form/react";

// Adds `?_form=sign-in` to the action URL: no change in the form markup.
const signInForm = createIsomorphicForm({
  identity: searchParamIdentity("sign-in"),
  schema,
  actionFn,
});

// Matches a field: render <input type="hidden" name="form" value="newsletter" /> in the form.
const newsletterForm = createIsomorphicForm({
  identity: fieldIdentity("form", "newsletter"),
  schema,
  actionFn,
});

// Any other strategy: `match` receives the form data, the request and its URL.
const wizardForm = createIsomorphicForm({
  identity: {
    match: ({ request }) => request.headers.get("cookie")?.includes("wizard=1") ?? false,
  },
  schema,
  actionFn,
});
```

`identity.actionUrl` can transform the action URL, and `identity.match` may be asynchronous.
The request body is read once and shared by every form loader of the page.

Use the same strategy for every form of a page: after a native submission, the page URL keeps the search parameter of the submitted form, and a form that does not set its own action URL would post it again.

### `useIsomorphicForm(loaderData, options?)`

Turns loader data into:

- `formProps`: props to spread onto the `<form>`
- `formState`: reactive state representing the current form lifecycle

Hook options:

- `defaultValues`: optional initial values for this hook instance; these seed `formState.values` and take precedence over defaults passed to the loader, which themselves take precedence over defaults configured on `createIsomorphicForm`
- `onSuccess`: optional callback invoked after a successful action
- `onError`: optional callback invoked for form-level errors and unexpected failures

### `formState`

`formState.status` can be:

- `idle`
- `pending`
- `success`
- `error`

`formState` also includes:

- `values`: the extracted form values
- `result`: present after a successful action
- `error.schema`: schema validation issues
- `error.form`: form-level action error or unexpected error

## Form Field Naming

Nested objects and arrays are extracted from `FormData` key names. By default, these delimiters are used:

- object properties: `.`
- array indexes: `[` and `]`

Examples:

- `title`
- `address.street`
- `items[0].label`

You can override these delimiters with `formDataOptions`.

## Error Handling

There are two error channels:

- schema errors: validation failed before your action ran
- form errors: your action returned `ok: false` or threw unexpectedly

Unexpected thrown errors are wrapped as `FormActionPanicError`.

## Repository

- Source: https://github.com/cahnory/tanstack-isomorphic-form/tree/main/libs/react
- Project documentation: https://github.com/cahnory/tanstack-isomorphic-form#readme
- Issues: https://github.com/cahnory/tanstack-isomorphic-form/issues

## License

MIT
