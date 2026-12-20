import type { ReactNode } from "react";

import {
  createIsomorphicForm,
  searchParamIdentity,
  formActionValidator,
} from "@tanstack-isomorphic-form/react";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { Status } from "../form-ui.tsx";

const newsletterSchema = z.object({ newsletterEmail: z.email() });

const subscribeAction = createServerFn({ method: "POST", strict: { input: false } })
  .validator(formActionValidator(newsletterSchema))
  .handler(async ({ data }) => ({ ok: true, result: data.newsletterEmail }));

// Loaded by the layout route: it shares every request with the forms of the child routes.
const newsletterForm = createIsomorphicForm({
  actionFn: subscribeAction,
  identity: searchParamIdentity("newsletter"),
  schema: newsletterSchema,
});

const MultiLayout = (): ReactNode => {
  const { formLoaderData } = Route.useLoaderData();
  const { formProps, formState } = newsletterForm.useIsomorphicForm(formLoaderData);

  return (
    <>
      <form {...formProps}>
        <h2>Newsletter</h2>
        <input name="newsletterEmail" aria-label="Newsletter email" />
        {formState.status === "success" ? (
          <p data-testid="newsletter-result">Subscribed {formState.result}</p>
        ) : null}
        <Status id="newsletter-status" state={formState} />
        <button type="submit">Subscribe</button>
      </form>
      <Outlet />
    </>
  );
};

export const Route = createFileRoute("/multi")({
  component: MultiLayout,
  loader: async (options) => ({ formLoaderData: await newsletterForm.loader(options) }),
});
