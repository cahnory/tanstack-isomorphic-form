import type { ReactNode } from "react";

import { createFileRoute } from "@tanstack/react-router";

const Item = (): ReactNode => {
  const { itemId } = Route.useParams();

  return <h1>Item {itemId}</h1>;
};

// The id decodes to a number, so redirects must pass it as one.
export const Route = createFileRoute("/items/$itemId")({
  component: Item,
  params: {
    parse: ({ itemId }) => ({ itemId: Number(itemId) }),
    stringify: ({ itemId }) => ({ itemId: String(itemId) }),
  },
});
