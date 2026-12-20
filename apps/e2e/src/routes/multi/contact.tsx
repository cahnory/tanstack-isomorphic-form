import type { ReactNode } from "react";

import {
  createIsomorphicForm,
  searchParamIdentity,
  formActionValidator,
} from "@tanstack-isomorphic-form/react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { Status } from "../../form-ui.tsx";

const contactSchema = z.object({ message: z.string().min(1) });

const contactAction = createServerFn({ method: "POST", strict: { input: false } })
  .validator(formActionValidator(contactSchema))
  .handler(async ({ data }) => ({ ok: true, result: data.message }));

const contactForm = createIsomorphicForm({
  actionFn: contactAction,
  identity: searchParamIdentity("contact"),
  schema: contactSchema,
});

const Contact = (): ReactNode => {
  const { formLoaderData } = Route.useLoaderData();
  const { formProps, formState } = contactForm.useIsomorphicForm(formLoaderData);

  return (
    <form {...formProps}>
      <h2>Contact</h2>
      <textarea name="message" aria-label="Message" />
      {formState.status === "success" ? (
        <p data-testid="contact-result">Sent {formState.result}</p>
      ) : null}
      <Status id="contact-status" state={formState} />
      <button type="submit">Send</button>
    </form>
  );
};

export const Route = createFileRoute("/multi/contact")({
  component: Contact,
  loader: async (options) => ({ formLoaderData: await contactForm.loader(options) }),
});
