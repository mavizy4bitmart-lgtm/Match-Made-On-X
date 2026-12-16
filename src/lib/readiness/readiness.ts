import { getLocale } from "next-intl/server";
import { cache } from "react";
import { Prisma } from "@/generated/prisma/client";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { requireVerifiedUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { requireCompleteProfile } from "@/lib/profile/profile";
import { getReadiness, type SavedAnswers } from "./status";
import type { ReadinessAnswers } from "./validation";

/**
 * The logged-in person's answers, or null before they give any. It takes no
 * user ID, so it can't be asked for anyone else's. For Server Components.
 */
export const getOwnReadiness = cache(async (): Promise<SavedAnswers | null> => {
  const { id } = await requireVerifiedUser();
  return getDb().readiness.findUnique({ where: { userId: id } });
});

/**
 * Call this wherever data is loaded for people who may enter matching. It
 * checks the login, the profile, and the readiness answers.
 *
 * Server Actions must call `requireVerifiedUser(locale)` first and pass the
 * language here too, because they can't read the page's.
 */
export async function requireReadiness(locale?: AppLocale): Promise<void> {
  await requireCompleteProfile(locale);
  if (getReadiness(await getOwnReadiness()).status !== "ready") {
    redirect({ href: "/readiness", locale: locale ?? (await getLocale()) });
  }
}

/**
 * Saves the answers, unless the person has to wait before answering again or
 * their answers changed at the same moment in another tab.
 */
export async function saveReadiness(
  userId: string,
  answers: ReadinessAnswers,
): Promise<"saved" | "refused"> {
  const { readiness } = getDb();
  const answeredAt = new Date();
  const current = await readiness.findUnique({ where: { userId } });

  if (!current) {
    try {
      await readiness.create({ data: { userId, ...answers, answeredAt } });
      return "saved";
    } catch (error) {
      if (isDuplicate(error)) return "refused";
      throw error;
    }
  }
  if (getReadiness(current, answeredAt).status === "waiting") return "refused";

  // Matching on the old date means answers that fail in one tab can't be
  // replaced by another tab that checked the waiting period just before.
  const { count } = await readiness.updateMany({
    where: { userId, answeredAt: current.answeredAt },
    data: { ...answers, answeredAt },
  });
  return count > 0 ? "saved" : "refused";
}

/** Another request created this person's row first. */
function isDuplicate(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}
