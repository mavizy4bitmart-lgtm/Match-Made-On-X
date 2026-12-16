import type { FieldErrors } from "@/lib/auth/validation";

/** Each code is a key under `Auth.formErrors` in the messages files. */
export type FormError =
  | "underage"
  | "wrongCredentials"
  | "tooManyAttempts"
  | "linkInvalid"
  | "wrongPassword"
  | "unexpected";

/** Codes, not text: Server Actions can't read the page's language, so forms translate. */
export interface FormState {
  success?: boolean;
  formError?: FormError;
  fieldErrors?: FieldErrors;
  /** What the person typed, to refill the form. Never includes passwords. */
  values?: { email?: string; dateOfBirth?: string; terms?: boolean };
}
