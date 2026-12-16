import { getDb } from "@/lib/db";
import type { ConsentSection } from "./options";
import type { FaithAnswers, SeekingAnswers } from "./validation";

/**
 * Which wording of each consent request people agree to. Change the version
 * whenever its text under `Profile.consent` changes its meaning: the next edit
 * then asks again, because agreeing to one text isn't agreeing to another.
 */
export const CONSENT_VERSIONS: Record<ConsentSection | "faithDisplay", string> =
  {
    seeking: "2026-12-16",
    faith: "2026-12-16",
    faithDisplay: "2026-12-16",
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

/**
 * `consented` is which boxes the person ticked on this form: one to store these
 * answers and find matches with them, and one to show their faith to others.
 */
export async function saveFaith(
  userId: string,
  faithAnswers: FaithAnswers,
  consented: { toStore: boolean; toDisplay: boolean },
): Promise<ConsentResult> {
  if (!revealsAnything(faithAnswers)) {
    // "Prefer not to say" everywhere: there is nothing to keep or agree to.
    await withdrawConsent(userId, "faith");
    return "saved";
  }
  const consentVersion = CONSENT_VERSIONS.faith;
  // Unlike the first box, this one is always on the form, so leaving it empty
  // hides their faith again.
  const isDisplayed = consented.toDisplay && faithAnswers.faith !== null;
  const answers = {
    ...faithAnswers,
    displayConsentedAt: isDisplayed ? new Date() : null,
    displayConsentVersion: isDisplayed ? CONSENT_VERSIONS.faithDisplay : null,
  };

  if (!consented.toStore) {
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
