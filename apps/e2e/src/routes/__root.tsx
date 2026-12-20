import { createRootRoute, HeadContent, Link, Scripts } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";

const RootDocument = ({ children }: { children: ReactNode }): ReactNode => {
  // Lets the tests wait for hydration before interacting with enhanced forms.
  useEffect(() => {
    document.documentElement.dataset.hydrated = "true";
  }, []);

  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <nav>
          <Link to="/">Home</Link> <Link to="/sign-in">Sign in</Link> <Link to="/todos">Todos</Link>{" "}
          <Link to="/upload">Upload</Link> <Link to="/multi/contact">Multi</Link>
        </nav>
        <main>{children}</main>
        <Scripts />
      </body>
    </html>
  );
};

export const Route = createRootRoute({
  head: () => ({
    // HTML expects the "utf-8" label.
    // oxlint-disable-next-line unicorn/text-encoding-identifier-case
    meta: [{ charSet: "utf-8" }, { title: "tanstack-isomorphic-form e2e" }],
  }),
  shellComponent: RootDocument,
});
