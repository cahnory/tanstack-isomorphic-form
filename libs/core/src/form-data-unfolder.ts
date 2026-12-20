export type UnfoldFormDataValue = FormDataEntryValue | FormDataEntryValue[] | UnfoldFormData;

export type UnfoldFormData = {
  [Key in string]: UnfoldFormDataValue;
};

export type FormDataToObjectOptions = {
  propertyStartDelimiter: string;
  propertyEndDelimiter: string;
  indexStartDelimiter: string;
  indexEndDelimiter: string;
};

const defaultUnfoldFormDataOptions = {
  indexEndDelimiter: "]",
  indexStartDelimiter: "[",
  propertyEndDelimiter: "",
  propertyStartDelimiter: ".",
};

// Path segments that would let a crafted field name reach an object prototype.
const forbiddenPathSegments = new Set(["__proto__", "constructor", "prototype"]);

// Local equivalent of `RegExp.escape`, which is not available in every browser yet.
// Only syntax characters are escaped: other identity escapes are invalid with the `u` flag.
const escapeRegExp = (value: string) => value.replaceAll(/[\\^$.*+?()[\]{}|/]/gu, String.raw`\$&`);

export const unfoldFormData = (
  formData: FormData,
  options: FormDataToObjectOptions | undefined = defaultUnfoldFormDataOptions,
) => {
  const result: UnfoldFormData = {};
  const splitRegExp = new RegExp(
    `(?:${[
      options.propertyStartDelimiter,
      options.propertyEndDelimiter,
      options.indexStartDelimiter,
      options.indexEndDelimiter,
    ]
      .filter((delimiter) => delimiter !== "")
      .map(escapeRegExp)
      .join("|")})+`,
    "u",
  );

  new Set(formData.keys()).forEach((key) => {
    // Closing delimiters leave empty segments (`items[0]` → `items`, `0`, ``): drop them.
    const path = key.split(splitRegExp).filter((chunk) => chunk !== "");

    if (path.length === 0 || path.some((chunk) => forbiddenPathSegments.has(chunk))) {
      return;
    }

    let base = result;

    path.forEach((chunk, index) => {
      if (index === path.length - 1) {
        const value = formData.getAll(key);
        if (0 in value) {
          base[chunk] = value.length > 1 ? value : value[0];
        }
      } else {
        if (
          typeof base[chunk] !== "object" ||
          Array.isArray(base[chunk]) ||
          base[chunk] instanceof File
        ) {
          base[chunk] = {};
        }
        base = base[chunk];
      }
    });
  });

  return result;
};
