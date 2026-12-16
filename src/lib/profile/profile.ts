import { getLocale } from "next-intl/server";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { requireVerifiedUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { getCompleteness } from "./completeness";
import type { PlainAnswers } from "./validation";

const include = { seeking: true, faith: true } satisfies Prisma.ProfileInclude;

export type OwnProfile = Prisma.ProfileGetPayload<{ include: typeof include }>;

/**
 * The logged-in person's profile, or null before they save anything. It takes
 * no user ID, so it can't be asked for anyone else's. For Server Components.
 */
export const getOwnProfile = cache(async (): Promise<OwnProfile | null> => {
  const { id } = await requireVerifiedUser();
  return getDb().profile.findUnique({ where: { userId: id }, include });
});

/**
 * Call this wherever data is loaded for people who have finished their profile.
 * Matching needs `requireReadiness()` instead.
 *
 * Server Actions must call `requireVerifiedUser(locale)` first and pass the
 * language here too, because they can't read the page's.
 */
export async function requireCompleteProfile(
  locale?: AppLocale,
): Promise<OwnProfile> {
  const profile = await getOwnProfile();
  if (!profile || !getCompleteness(profile).isComplete) {
    return redirect({
      href: "/profile",
      locale: locale ?? (await getLocale()),
    });
  }
  return profile;
}

/** Saves answers that need no consent. The others go through consent.ts. */
export async function saveAnswers(
  userId: string,
  answers: PlainAnswers,
): Promise<void> {
  await getDb().profile.upsert({
    where: { userId },
    create: { userId, ...answers },
    update: answers,
  });
}
