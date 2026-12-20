import { expect, type Page, test as base } from "@playwright/test";

export { expect } from "@playwright/test";

type FormPage = {
  /** Whether the current project runs with JavaScript (enhanced forms). */
  withJs: boolean;
  /** Opens a page and, with JavaScript, waits until the forms are enhanced. */
  open: (path: string) => Promise<void>;
  /**
   * Fails if the page did a full document load since `open`: with JavaScript, a
   * submission must stay a client-side update.
   */
  expectNoDocumentReload: () => Promise<void>;
};

export const test = base.extend<FormPage>({
  expectNoDocumentReload: async ({ page, withJs }, use) => {
    await use(async () => {
      if (withJs) {
        expect(await page.evaluate(() => "e2eMarker" in window)).toBe(true);
      }
    });
  },
  open: async ({ page, withJs }, use) => {
    await use(async (path) => {
      await page.goto(path);

      if (withJs) {
        await expect(page.locator("html[data-hydrated]")).toBeAttached();
        await page.evaluate(() => Object.assign(window, { e2eMarker: true }));
      }
    });
  },
  withJs: async ({ javaScriptEnabled }, use) => {
    await use(javaScriptEnabled);
  },
});

export const status = (page: Page, id = "status") => page.getByTestId(id);
