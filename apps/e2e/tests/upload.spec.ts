import type { uploadAction } from "../src/upload-action.ts";

import { expect, test } from "./fixtures.ts";

// Type level: a form action only accepts files within FormData.
type UploadActionData = Parameters<typeof uploadAction>[0]["data"];
export const formDataWithFile: UploadActionData = new FormData();
// @ts-expect-error The document field only accepts a file, which an object cannot carry.
export const objectWithFile: UploadActionData = { document: new File([], "hello.txt") };

test("uploads a file with a multipart form", async ({ page, open, expectNoDocumentReload }) => {
  await open("/upload");
  await expect(page.locator("form")).toHaveAttribute("enctype", "multipart/form-data");

  await page.locator('input[name="document"]').setInputFiles({
    buffer: Buffer.from("hello world"),
    mimeType: "text/plain",
    name: "hello.txt",
  });
  await page.getByRole("button", { name: "Upload" }).click();

  await expect(page.getByTestId("result")).toHaveText("hello.txt: hello world");
  await expectNoDocumentReload();
});
