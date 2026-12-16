import type { Prisma } from "@/generated/prisma/client";
import { getAge } from "@/lib/auth/age";
import { type CompleteProfile, isComplete } from "@/lib/profile/completeness";
import { getReadiness, type SavedAnswers } from "@/lib/readiness/status";

/** Everything matching reads about a person. Never send it to the browser: see card.ts. */
export const accountSelect = {
  id: true,
  dateOfBirth: true,
  profile: { include: { seeking: true, faith: true } },
  readiness: true,
} satisfies Prisma.UserSelect;

export type Account = Prisma.UserGetPayload<{ select: typeof accountSelect }>;

/** Someone who is allowed in matching. Only `toMatchPerson` should make one. */
export interface MatchPerson {
  id: string;
  dateOfBirth: Date;
  age: number;
  profile: CompleteProfile;
  readiness: SavedAnswers;
}

/** Null if their profile isn't complete or they haven't passed the readiness gate. */
export function toMatchPerson(
  { id, dateOfBirth, profile, readiness }: Account,
  now: Date = new Date(),
): MatchPerson | null {
  if (!isComplete(profile) || !readiness) return null;
  if (getReadiness(readiness, now).status !== "ready") return null;
  return {
    id,
    dateOfBirth,
    age: getAge(dateOfBirth, now),
    profile,
    readiness,
  };
}

/** What someone agreed to show of their faith, or null if it is unshared or hidden. */
export function shownFaith(profile: Account["profile"]) {
  const faith = profile?.faith;
  return faith?.faith && faith.displayConsentedAt
    ? { faith: faith.faith, faithOther: faith.faithOther }
    : null;
}
