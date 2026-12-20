import type { ReactNode } from "react";

import { createFileRoute } from "@tanstack/react-router";

const Welcome = (): ReactNode => <h1>Welcome</h1>;

export const Route = createFileRoute("/welcome")({ component: Welcome });
