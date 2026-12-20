import { expect, test } from "./fixtures.ts";

test("uploads a file with a multipart form", async ({ page, open, withJs }) => {
  // TanStack Start cannot serialize a File nested in the server function data
  // ("Seroval Error"): only a whole FormData is sent as multipart.
  test.fixme(withJs, "Enhanced submissions cannot send files to the server function yet");

  await open("/upload");
  await expect(page.locator("form")).toHaveAttribute("enctype", "multipart/form-data");

  await page.locator('input[name="document"]').setInputFiles({
    buffer: Buffer.from("hello world"),
    mimeType: "text/plain",
    name: "hello.txt",
  });
  await page.getByRole("button", { name: "Upload" }).click();

  await expect(page.getByTestId("result")).toHaveText("hello.txt: hello world");
});
