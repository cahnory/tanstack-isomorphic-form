import { expect, status, test } from "./fixtures.ts";

test.describe("todos", () => {
  test("shows each result of consecutive successful submissions", async ({
    page,
    open,
    expectNoDocumentReload,
  }) => {
    await open("/todos");

    for (const title of ["Buy milk", "Walk the dog"]) {
      await page.getByLabel("Title").fill(title);
      await page.getByRole("button", { name: "Add" }).click();
      await expect(page.getByTestId("result")).toContainText(`Created ${title} #`);
      await expect(status(page)).toHaveText("success");
    }

    await expectNoDocumentReload();
  });

  test("applies schema transforms in the action (checkbox as z.stringbool)", async ({
    page,
    open,
  }) => {
    await open("/todos");
    await page.getByLabel("Title").fill("Pay taxes");
    await page.getByLabel("Urgent").check();
    await page.getByRole("button", { name: "Add" }).click();

    await expect(page.getByTestId("result")).toContainText("Created Pay taxes (urgent)");
  });

  test("reports a missing title, then a rejected title, then succeeds", async ({ page, open }) => {
    await open("/todos");
    await page.getByRole("button", { name: "Add" }).click();
    await expect(page.getByTestId("title-error")).toHaveText("Title is required");

    await page.getByLabel("Title").fill("reject");
    await page.getByRole("button", { name: "Add" }).click();
    await expect(page.getByTestId("form-error")).toHaveText("Title rejected");
    await expect(page.getByTestId("title-error")).toBeHidden();

    await page.getByLabel("Title").fill("Accepted");
    await page.getByRole("button", { name: "Add" }).click();
    await expect(page.getByTestId("result")).toContainText("Created Accepted");
    await expect(page.getByTestId("form-error")).toBeHidden();
  });

  test("reports a crashing action, then accepts a new submission", async ({
    page,
    open,
    withJs,
  }) => {
    await open("/todos");
    await page.getByLabel("Title").fill("panic");
    await page.getByRole("button", { name: "Add" }).click();

    await expect(page.getByTestId("panic")).toBeVisible();
    await expect(status(page)).toHaveText("error");

    if (!withJs) {
      // The server error is logged, not rendered into the page.
      expect(await page.content()).not.toContain("SECRET_DATABASE_MESSAGE");
    }

    await page.getByLabel("Title").fill("After the crash");
    await page.getByRole("button", { name: "Add" }).click();
    await expect(page.getByTestId("result")).toContainText("Created After the crash");
  });
});
