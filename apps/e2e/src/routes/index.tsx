import type { ReactNode } from "react";

import { createFileRoute } from "@tanstack/react-router";

const Home = (): ReactNode => <h1>Isomorphic form e2e</h1>;

export const Route = createFileRoute("/")({ component: Home });
