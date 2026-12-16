// Rules for text that people write and others read. Forms add their own limits and errors.

// Characters that reverse or hide the text around them, on our pages as well.
// Zero-width joiners stay allowed: Persian, Hindi, and others need them.
const TEXT_DIRECTION_OVERRIDES = /[‪-‮⁦-⁩]/;
const CONTROL_CHARACTERS = /[\p{Cc}\p{Zl}\p{Zp}]/u;

/** Tidy edges, one kind of line break, and one spelling for each accented letter. */
export const tidy = (value: string): string =>
  // Browsers send line breaks as two characters.
  value.replace(/\r\n?/g, "\n").normalize("NFC").trim();

/** Counts whole characters, so an emoji or a rare letter isn't counted twice. */
export const fits = (max: number) => (value: string) =>
  [...value].length <= max;

export const isSafeLine = (value: string): boolean =>
  !CONTROL_CHARACTERS.test(value) && !TEXT_DIRECTION_OVERRIDES.test(value);

/** Like `isSafeLine`, but allows line breaks and tabs. */
export const isSafeText = (value: string): boolean =>
  isSafeLine(value.replace(/[\n\t]/g, ""));
