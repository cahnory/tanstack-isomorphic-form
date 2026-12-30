import type { ReactNode } from "react";

import {
  createIsomorphicForm,
  formActionValidator,
  redirectAfterAction,
} from "@tanstack-isomorphic-form/react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// An empty status lets the form loader pick the redirect status.
const redirectSchema = z.object({
  href: z.string().optional(),
  statusCode: z.coerce.number().int().optional(),
});

const redirectAction = createServerFn({ method: "POST", strict: { input: false } })
  .validator(formActionValidator(redirectSchema))
  .handler(async ({ data }) => {
    if (data.href !== undefined) {
      return redirectAfterAction({ href: data.href });
    }

    return data.statusCode === undefined
      ? redirectAfterAction({ to: "/welcome" })
      : redirectAfterAction({ statusCode: data.statusCode, to: "/welcome" });
  });

const redirectForm = createIsomorphicForm({ actionFn: redirectAction, schema: redirectSchema });

const RedirectStatus = (): ReactNode => {
  const { formLoaderData } = Route.useLoaderData();
  const { formProps } = redirectForm.useIsomorphicForm(formLoaderData);

  return (
    <form {...formProps}>
      <h1>Redirect status</h1>
      <button type="submit">Continue</button>
    </form>
  );
};

export const Route = createFileRoute("/redirect-status")({
  component: RedirectStatus,
  loader: async (options) => ({ formLoaderData: await redirectForm.loader(options) }),
});
