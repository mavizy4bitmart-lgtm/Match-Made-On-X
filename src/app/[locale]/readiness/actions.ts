"use server";

import { redirect } from "@/i18n/navigation";
import { requireVerifiedUser } from "@/lib/auth/session";
import { localeSchema } from "@/lib/auth/validation";
import { readForm } from "@/lib/profile/form-values";
import { requireCompleteProfile } from "@/lib/profile/profile";
import { findGateFailures } from "@/lib/readiness/gate";
import { saveReadiness } from "@/lib/readiness/readiness";
import {
  readinessSchema,
  toReadinessFieldErrors,
} from "@/lib/readiness/validation";
import type { ReadinessFormState } from "./form-state";

// Every export here is a public endpoint: anyone can call it with any input.
// The answers are always the logged-in person's. Never read a user ID from the form.

export async function submitReadiness(
  previous: ReadinessFormState,
  form: FormData,
): Promise<ReadinessFormState> {
  const { locale } = localeSchema.parse(Object.fromEntries(form));
  const user = await requireVerifiedUser(locale);
  await requireCompleteProfile(locale);

  const values = readForm(form);
  const input = readinessSchema.safeParse(values);
  if (!input.success) {
    return {
      fieldErrors: toReadinessFieldErrors(input.error),
      values,
      attempt: (previous.attempt ?? 0) + 1,
    };
  }

  const result = await saveReadiness(user.id, input.data);
  const passed =
    result === "saved" && findGateFailures(input.data).length === 0;
  // /readiness explains whatever is saved now, including why a save was refused.
  return redirect({ href: passed ? "/app" : "/readiness", locale });
}
