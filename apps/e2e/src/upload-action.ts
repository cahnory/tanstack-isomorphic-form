import { formActionValidator } from "@tanstack-isomorphic-form/react";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const uploadSchema = z.object({ document: z.file() });

export const uploadAction = createServerFn({ method: "POST", strict: { input: false } })
  .validator(formActionValidator(uploadSchema))
  .handler(async ({ data }) => ({
    ok: true,
    result: { content: await data.document.text(), name: data.document.name },
  }));
