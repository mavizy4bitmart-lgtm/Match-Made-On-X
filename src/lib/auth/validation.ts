import { z } from "zod";
import { routing } from "@/i18n/routing";
import { parseCalendarDate } from "./age";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./password-limits";

/** Each code is a key under `Auth.fieldErrors` in the messages files. */
export const FIELD_ERRORS = [
  "emailInvalid",
  "passwordRequired",
  "passwordTooShort",
  "passwordTooLong",
  "dateInvalid",
  "termsRequired",
  "invalid",
] as const;

export type FieldError = (typeof FIELD_ERRORS)[number];
export type FieldErrors = Partial<Record<string, FieldError>>;

/** Makes a misspelled code a type error. */
const code = (error: FieldError) => ({ error });

const email = z
  .string(code("emailInvalid"))
  .trim()
  .toLowerCase()
  .max(254, code("emailInvalid"))
  .pipe(z.email(code("emailInvalid")));

const newPassword = z
  .string(code("passwordTooShort"))
  .min(PASSWORD_MIN_LENGTH, code("passwordTooShort"))
  .max(PASSWORD_MAX_LENGTH, code("passwordTooLong"));

const dateOfBirth = z.string(code("dateInvalid")).transform((value, ctx) => {
  const date = parseCalendarDate(value);
  if (!date || date.getUTCFullYear() < 1900 || date.getTime() > Date.now()) {
    ctx.addIssue({ code: "custom", message: code("dateInvalid").error });
    return z.NEVER;
  }
  return date;
});

const locale = z.enum(routing.locales, code("invalid"));

// Long enough for any link we send, short enough to reject junk early.
const token = z.string(code("invalid")).min(1, code("invalid")).max(2048);

export const signUpSchema = z.object({
  email,
  password: newPassword,
  dateOfBirth,
  // The value a ticked checkbox sends; an unticked one sends nothing.
  terms: z.literal("on", code("termsRequired")),
  locale,
});

export const logInSchema = z.object({
  email,
  // Only new passwords have a minimum: "too short" here would hint at the real one.
  password: z
    .string(code("passwordRequired"))
    .min(1, code("passwordRequired"))
    .max(PASSWORD_MAX_LENGTH, code("passwordTooLong")),
  locale,
});

export const requestResetSchema = z.object({ email, locale });

export const resetPasswordSchema = z.object({
  token,
  password: newPassword,
  locale,
});

export const confirmEmailSchema = z.object({ token });

export const localeSchema = z.object({ locale });

function isFieldError(value: string): value is FieldError {
  return (FIELD_ERRORS as readonly string[]).includes(value);
}

/** The first problem with each field. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    errors[field] ??= isFieldError(issue.message) ? issue.message : "invalid";
  }
  return errors;
}
