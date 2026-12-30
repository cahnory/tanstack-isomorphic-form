import type { APIRequestContext } from "@playwright/test";

import { expect, test } from "./fixtures.ts";

const submit = (request: APIRequestContext, form: Record<string, string> = {}) =>
  request.post("/redirect-status", {
    form,
    headers: { "sec-fetch-site": "same-origin" },
    maxRedirects: 0,
  });

test.describe("redirect after a native submission", () => {
  test.skip(({ javaScriptEnabled }) => javaScriptEnabled, "HTTP only");

  test("uses 303 so the browser loads the destination with a GET", async ({ request }) => {
    const response = await submit(request);

    expect(response.status()).toBe(303);
    expect(response.headers().location).toMatch(/\/welcome$/u);
  });

  test("keeps an explicit status code", async ({ request }) => {
    const response = await submit(request, { statusCode: "307" });

    expect(response.status()).toBe(307);
    expect(response.headers().location).toMatch(/\/welcome$/u);
  });

  test("follows a plain href", async ({ request }) => {
    const response = await submit(request, { href: "/welcome?from=href" });

    expect(response.status()).toBe(303);
    expect(response.headers().location).toMatch(/\/welcome\?from=href$/u);
  });
});

test("the destination is not submitted again", async ({ page, open }) => {
  const methods: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/welcome") {
      methods.push(request.method());
    }
  });

  await open("/redirect-status");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("heading", { name: "Welcome" })).toBeVisible();
  expect(methods.filter((method) => method !== "GET")).toEqual([]);
});
