import type { FormValues } from "@/lib/profile/form-values";
import type { ReadinessFieldErrors } from "@/lib/readiness/validation";

/** Codes, not text: Server Actions can't read the page's language, so forms translate. */
export interface ReadinessFormState {
  fieldErrors?: ReadinessFieldErrors;
  /** What the person chose, to refill the form. */
  values?: FormValues;
  /** Changes with every result, so the form knows to refill its fields. */
  attempt?: number;
}
