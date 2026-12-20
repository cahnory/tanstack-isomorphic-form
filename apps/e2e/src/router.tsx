import { createRouter } from "@tanstack/react-router";

import { routeTree } from "./routeTree.gen.ts";

export const getRouter = () => createRouter({ routeTree, scrollRestoration: true });

declare module "@tanstack/react-router" {
  // Declaration merging requires an interface.
  // oxlint-disable-next-line typescript/consistent-type-definitions
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
