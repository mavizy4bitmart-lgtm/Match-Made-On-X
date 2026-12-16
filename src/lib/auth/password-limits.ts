// Separate from validation.ts so forms can show these without sending Zod to the browser.
export const PASSWORD_MIN_LENGTH = 12;
// Hashing is deliberately slow, so an unlimited length would let one request tie up the server.
export const PASSWORD_MAX_LENGTH = 128;
