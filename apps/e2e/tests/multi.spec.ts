import { expect, test } from "./fixtures.ts";

test.describe("several forms on the same page", () => {
  test("only runs the action of the submitted form", async ({ page, open, withJs }) => {
    await open("/multi/contact");

    await page.getByLabel("Newsletter email").fill("jane@example.com");
    await page.getByRole("button", { name: "Subscribe" }).click();
    await expect(page.getByTestId("newsletter-result")).toHaveText("Subscribed jane@example.com");
    await expect(page.getByTestId("contact-status")).toHaveText("idle");

    await page.getByLabel("Message").fill("Hello");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByTestId("contact-result")).toHaveText("Sent Hello");

    if (!withJs) {
      // A native submission reloads the page: the newsletter form is idle again.
      await expect(page.getByTestId("newsletter-status")).toHaveText("idle");
    }
  });
});
