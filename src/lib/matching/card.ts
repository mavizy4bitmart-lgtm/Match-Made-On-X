import type { Faith } from "@/generated/prisma/enums";
import { getAge } from "@/lib/auth/age";
import { type Account, shownFaith } from "./person";

/** Everything one person may see about another. Add a field only with a privacy review. */
export interface PersonCard {
  displayName: string;
  age: number;
  country: string;
  city: string;
  languages: string[];
  aboutMe: string;
  /** Null when they haven't agreed to show it. It doesn't say whether they shared one. */
  faith: { faith: Faith; faithOther: string | null } | null;
}

/** Null if the profile lacks an answer the card needs. */
export function toCard(
  { dateOfBirth, profile }: Pick<Account, "dateOfBirth" | "profile">,
  now: Date = new Date(),
): PersonCard | null {
  if (!profile) return null;
  const { displayName, country, city, languages, aboutMe } = profile;
  if (!displayName || !country || !city || !aboutMe) return null;
  return {
    displayName,
    age: getAge(dateOfBirth, now),
    country,
    city,
    languages,
    aboutMe,
    faith: shownFaith(profile),
  };
}
