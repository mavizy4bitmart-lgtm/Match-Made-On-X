import type { FormValues } from "@/lib/profile/form-values";
import type { ProfileFieldErrors } from "@/lib/profile/validation";

/** Codes, not text: Server Actions can't read the page's language, so forms translate. */
export interface ProfileFormState {
  fieldErrors?: ProfileFieldErrors;
  /** What the person entered, to refill the form. */
  values?: FormValues;
  /** Changes with every result, so the form knows to refill its fields. */
  attempt?: number;
}
