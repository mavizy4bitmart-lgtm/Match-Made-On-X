import type { Faith, FaithImportance } from "@/generated/prisma/enums";
import { completeProfile } from "@/lib/profile/test-profile";
import { passingAnswers } from "@/lib/readiness/test-answers";
import { type Account, type MatchPerson, toMatchPerson } from "./person";

export const NOW = new Date("2026-06-15T12:00:00Z");

type Profile = NonNullable<Account["profile"]>;

interface Changes {
  id?: string;
  age?: number;
  profile?: Partial<Profile>;
  readiness?: Partial<NonNullable<Account["readiness"]>>;
}

/** For unit tests: who this person wants to meet. */
export const seeking = (
  ...genders: NonNullable<Profile["seeking"]>["genders"]
): Profile["seeking"] => ({
  userId: "unused",
  genders,
  consentedAt: new Date(0),
  consentVersion: "1",
});

/** For unit tests: answers about faith, shown to others unless `hidden`. */
export const believes = (
  faith: Faith | null,
  {
    importance = null,
    accepts = [],
    hidden = false,
  }: {
    importance?: FaithImportance | null;
    accepts?: Faith[];
    hidden?: boolean;
  } = {},
): Profile["faith"] => ({
  userId: "unused",
  faith,
  faithOther: faith === "OTHER" ? "Druze" : null,
  importance,
  acceptedFaiths: accepts,
  consentedAt: new Date(0),
  consentVersion: "1",
  displayConsentedAt: hidden ? null : new Date(0),
  displayConsentVersion: hidden ? null : "1",
});

export function makeAccount({
  id = "a",
  age = 30,
  profile,
  readiness,
}: Changes = {}): Account {
  const dateOfBirth = new Date("2026-01-01T00:00:00Z");
  dateOfBirth.setUTCFullYear(2026 - age);
  return {
    id,
    dateOfBirth,
    profile: { ...completeProfile, ...profile, userId: id },
    readiness: {
      ...passingAnswers,
      answeredAt: NOW,
      ...readiness,
      userId: id,
    },
  };
}

/** For unit tests: a woman who wants to meet men. */
export function woman(changes: Changes = {}): MatchPerson {
  return inMatching(makeAccount({ id: "woman", ...changes }));
}

/** For unit tests: a man who wants to meet women, and fits `woman()` in every way. */
export function man(changes: Changes = {}): MatchPerson {
  return inMatching(
    makeAccount({
      id: "man",
      ...changes,
      profile: {
        gender: "MAN",
        seeking: seeking("WOMAN"),
        displayName: "Tunde",
        ...changes.profile,
      },
    }),
  );
}

function inMatching(account: Account): MatchPerson {
  const person = toMatchPerson(account, NOW);
  if (!person) throw new Error("This test person isn't allowed in matching");
  return person;
}
