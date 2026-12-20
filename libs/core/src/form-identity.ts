/** A native form submission, as read on the server. */
export type FormSubmission = {
  formData: FormData;
  request: Request;
};

/**
 * Tells which form a native submission targets, so that several forms can be
 * loaded by the same page (in one route, or in nested routes).
 *
 * The strategy is up to you: a search parameter, a hidden field, a cookie…
 */
export type FormIdentity = {
  /** Transforms the action URL rendered in the form props (e.g. to add a search parameter). */
  actionUrl?: ((href: string) => string) | undefined;
  /** Whether a native submission targets this form. Other forms stay idle. */
  match: (submission: FormSubmission & { url: URL }) => boolean | Promise<boolean>;
};

// The href only serves as a relative reference: the base origin is never exposed.
const parseHref = (href: string) => new URL(href, "http://localhost");

/**
 * Identifies the form with a search parameter added to its action URL
 * (`?_form=<value>` by default). It needs no change in the form markup.
 */
export const searchParamIdentity = (value: string, name = "_form"): FormIdentity => ({
  actionUrl: (href) => {
    const url = parseHref(href);
    url.searchParams.set(name, value);

    return `${url.pathname}${url.search}${url.hash}`;
  },
  match: ({ url }) => url.searchParams.get(name) === value,
});

/**
 * Identifies the form with a field of the submitted form data, typically
 * `<input type="hidden" name={name} value={value} />` or a named submit button.
 */
export const fieldIdentity = (name: string, value: string): FormIdentity => ({
  match: ({ formData }) => formData.get(name) === value,
});
