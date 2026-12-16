"use server";

import { redirect } from "@/i18n/navigation";
import { requireVerifiedUser } from "@/lib/auth/session";
import { localeSchema } from "@/lib/auth/validation";
import {
  type ConsentResult,
  saveFaith,
  saveSeeking,
  withdrawConsent,
} from "@/lib/profile/consent";
import { readForm } from "@/lib/profile/form-values";
import { saveAnswers } from "@/lib/profile/profile";
import {
  aboutSchema,
  basicsSchema,
  consentSectionSchema,
  dealBreakersSchema,
  faithSchema,
  familySchema,
  preferencesSchema,
  sectionSchema,
  seekingSchema,
  toProfileFieldErrors,
} from "@/lib/profile/validation";
import type { ProfileFormState } from "./form-state";

// Every export here is a public endpoint: anyone can call it with any input.
// The profile is always the logged-in person's. Never read a user ID from the form.

export async function saveSection(
  previous: ProfileFormState,
  form: FormData,
): Promise<ProfileFormState> {
  const { locale } = localeSchema.parse(Object.fromEntries(form));
  const user = await requireVerifiedUser(locale);

  const values = readForm(form);
  const problem = (fieldErrors: ProfileFormState["fieldErrors"]) => ({
    fieldErrors,
    values,
    attempt: (previous.attempt ?? 0) + 1,
  });

  const section = sectionSchema.parse(values.section);
  let result: ConsentResult = "saved";

  switch (section) {
    case "seeking": {
      const input = seekingSchema.safeParse(values);
      if (!input.success) return problem(toProfileFieldErrors(input.error));
      result = await saveSeeking(user.id, input.data, values.consent === "on");
      break;
    }
    case "faith": {
      const input = faithSchema.safeParse(values);
      if (!input.success) return problem(toProfileFieldErrors(input.error));
      result = await saveFaith(user.id, input.data, {
        toStore: values.consent === "on",
        toDisplay: values.displayConsent === "on",
      });
      break;
    }
    default: {
      const input = PLAIN_SCHEMAS[section].safeParse(values);
      if (!input.success) return problem(toProfileFieldErrors(input.error));
      await saveAnswers(user.id, input.data);
    }
  }

  if (result === "consentRequired") {
    return problem({ consent: "consentRequired" });
  }
  return redirect({
    href: { pathname: "/profile", query: { saved: "1" } },
    locale,
  });
}

const PLAIN_SCHEMAS = {
  basics: basicsSchema,
  family: familySchema,
  about: aboutSchema,
  preferences: preferencesSchema,
  "deal-breakers": dealBreakersSchema,
};

export async function withdraw(form: FormData): Promise<void> {
  const { locale } = localeSchema.parse(Object.fromEntries(form));
  const user = await requireVerifiedUser(locale);

  await withdrawConsent(
    user.id,
    consentSectionSchema.parse(form.get("section")),
  );
  redirect({
    href: { pathname: "/profile", query: { withdrawn: "1" } },
    locale,
  });
}
