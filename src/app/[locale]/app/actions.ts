"use server";

import { z } from "zod";
import { Decision } from "@/generated/prisma/enums";
import { redirect } from "@/i18n/navigation";
import { requireVerifiedUser } from "@/lib/auth/session";
import { localeSchema } from "@/lib/auth/validation";
import { decide } from "@/lib/matching/suggestions";
import { requireReadiness } from "@/lib/readiness/readiness";

const answerSchema = z.object({
  suggestionId: z.uuid(),
  decision: z.enum(Decision),
});

// Every export here is a public endpoint: anyone can call it with any input.
// `decide` only finds suggestions that belong to the logged-in person.

export async function answerSuggestion(form: FormData): Promise<void> {
  const values = Object.fromEntries(form);
  const { locale } = localeSchema.parse(values);
  const user = await requireVerifiedUser(locale);
  await requireReadiness(locale);

  const { suggestionId, decision } = answerSchema.parse(values);
  const result = await decide(user.id, suggestionId, decision);
  redirect({ href: { pathname: "/app", query: { result } }, locale });
}
