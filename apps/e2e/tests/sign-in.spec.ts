import { expect, status, test } from "./fixtures.ts";

test.describe("sign-in", () => {
  test("reports schema errors on each field", async ({ page, open, expectNoDocumentReload }) => {
    await open("/sign-in");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password").fill("short");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page.getByTestId("email-error")).toHaveText("Invalid email");
    await expect(page.getByTestId("password-error")).toHaveText("Password too short");
    await expect(status(page)).toHaveText("error");
    await expectNoDocumentReload();
  });

  test("keeps the submitted email but never sends the password back", async ({
    page,
    open,
    withJs,
  }) => {
    await open("/sign-in");
    await page.getByLabel("Email").fill("jane@example.com");
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page.getByTestId("form-error")).toHaveText("No account matches jane@example.com");
    await expect(page.getByLabel("Email")).toHaveValue("jane@example.com");

    if (!withJs) {
      // The page was rendered by the server from the sanitized values.
      await expect(page.getByLabel("Password")).toHaveValue("");
      expect(await page.content()).not.toContain("wrong-password");
    }
  });

  test("accepts several failed attempts in a row, then signs in", async ({
    page,
    open,
    expectNoDocumentReload,
  }) => {
    await open("/sign-in");

    for (const email of ["first@example.com", "second@example.com", "third@example.com"]) {
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill("wrong-password");
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(page.getByTestId("form-error")).toHaveText(`No account matches ${email}`);
    }

    await page.getByLabel("Password").fill("correct-password");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/welcome$/u);
    await expect(page.getByRole("heading", { name: "Welcome" })).toBeVisible();
    await expectNoDocumentReload();
  });

  test("signs in after fixing schema errors", async ({ page, open }) => {
    await open("/sign-in");
    await page.getByLabel("Email").fill("jane");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByTestId("email-error")).toBeVisible();

    await page.getByLabel("Email").fill("jane@example.com");
    await page.getByLabel("Password").fill("correct-password");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/welcome$/u);
  });
});
