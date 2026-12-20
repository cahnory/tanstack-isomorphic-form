import { expect, test } from "./fixtures.ts";

// React separates adjacent text nodes with comments in server-rendered HTML.
const pageText = async (response: { text: () => Promise<string> }) =>
  (await response.text()).replaceAll("<!-- -->", "");

// HTTP level checks: they do not depend on JavaScript.
test.describe("native submission security", () => {
  test.skip(({ javaScriptEnabled }) => javaScriptEnabled, "HTTP only");

  test("ignores cross-site submissions", async ({ request }) => {
    const crossSite = await request.post("/todos", {
      form: { title: "From another site" },
      headers: { "sec-fetch-site": "cross-site" },
    });
    expect(await pageText(crossSite)).not.toContain("Created From another site");

    const sameOrigin = await request.post("/todos", {
      form: { title: "From this site" },
      headers: { "sec-fetch-site": "same-origin" },
    });
    expect(await pageText(sameOrigin)).toContain("Created From this site");
  });

  test("only runs the form targeted by the action URL", async ({ request }) => {
    const response = await request.post("/multi/contact?_form=contact", {
      form: { message: "Hi", newsletterEmail: "jane@example.com" },
    });
    const html = await pageText(response);

    expect(html).toContain("Sent Hi");
    expect(html).not.toContain("Subscribed jane@example.com");
  });
});
