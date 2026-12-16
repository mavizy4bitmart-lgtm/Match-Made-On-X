import { getDb } from "@/lib/db";
import type { ConsentSection } from "./options";
import type { FaithAnswers, SeekingAnswers } from "./validation";

/**
 * Which wording of each consent request people agree to. Change the version
 * whenever its text under `Profile.consent` changes its meaning: the next edit
 * then asks again, because agreeing to one text isn't agreeing to another.
 */
export const CONSENT_VERSIONS: Record<ConsentSection, string> = {
  seeking: "2026-12-16",
  faith: "2026-12-16",
};

export type ConsentResult = "saved" | "consentRequired";

/** `consented` is whether the person ticked the box on this form. */
export async function saveSeeking(
  userId: string,
  answers: SeekingAnswers,
  consented: boolean,
): Promise<ConsentResult> {
  const consentVersion = CONSENT_VERSIONS.seeking;

  if (!consented) {
    // Checks for earlier consent and saves in one statement, so a withdrawal
    // at the same moment can't be undone by this edit.
    const { count } = await getDb().profileSeeking.updateMany({
      where: { userId, consentVersion },
      data: answers,
    });
    return count > 0 ? "saved" : "consentRequired";
  }

  const row = { ...answers, consentVersion, consentedAt: new Date() };
  await getDb().profile.upsert({
    where: { userId },
    create: { userId, seeking: { create: row } },
    update: { seeking: { upsert: { create: row, update: row } } },
  });
  return "saved";
}

/** `consented` is whether the person ticked the box on this form. */
export async function saveFaith(
  userId: string,
  answers: FaithAnswers,
  consented: boolean,
): Promise<ConsentResult> {
  if (!revealsAnything(answers)) {
    // "Prefer not to say" everywhere: there is nothing to keep or agree to.
    await withdrawConsent(userId, "faith");
    return "saved";
  }
  const consentVersion = CONSENT_VERSIONS.faith;

  if (!consented) {
    // One statement, for the same reason as in saveSeeking.
    const { count } = await getDb().profileFaith.updateMany({
      where: { userId, consentVersion },
      data: answers,
    });
    return count > 0 ? "saved" : "consentRequired";
  }

  const row = { ...answers, consentVersion, consentedAt: new Date() };
  await getDb().profile.upsert({
    where: { userId },
    create: { userId, faith: { create: row } },
    update: { faith: { upsert: { create: row, update: row } } },
  });
  return "saved";
}

function revealsAnything(answers: FaithAnswers): boolean {
  return (
    answers.faith !== null ||
    answers.importance !== null ||
    answers.acceptedFaiths.length > 0
  );
}

/** Deletes every answer that consent covered, along with the consent itself. */
export async function withdrawConsent(
  userId: string,
  section: ConsentSection,
): Promise<void> {
  const where = { userId };
  switch (section) {
    case "seeking":
      await getDb().profileSeeking.deleteMany({ where });
      return;
    case "faith":
      await getDb().profileFaith.deleteMany({ where });
      return;
  }
}
