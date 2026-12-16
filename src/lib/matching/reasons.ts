import { type MatchPerson, shownFaith } from "./person";
import { type Factor, FACTORS, getFit, sharedLanguages } from "./score";

const MAX_REASONS = 3;
const MIN_REASONS = 2;

/** Each code is a key under `Matching.reasons` in the messages files. */
export const REASON_CODES = [
  "bothWantChildren",
  "neitherWantsChildren",
  "bothOpenToChildren",
  "sameFaith",
  "similarTimeline",
  "sharedLanguages",
  "similarFamilyInvolvement",
  "sameCountry",
  "willingToRelocate",
  "agesFit",
  "locationsFit",
] as const;

type ReasonCode = (typeof REASON_CODES)[number];

export type Reason =
  | { code: Exclude<ReasonCode, "sharedLanguages"> }
  | { code: "sharedLanguages"; languages: string[] };

/** The text for a factor on which these two fit fully, or null if it can't be shown. */
function reasonFor(
  factor: Factor,
  me: MatchPerson,
  other: MatchPerson,
): Reason | null {
  switch (factor) {
    case "children":
      switch (other.profile.wantsChildren) {
        case "YES":
          return { code: "bothWantChildren" };
        case "NO":
          return { code: "neitherWantsChildren" };
        case "OPEN":
          return { code: "bothOpenToChildren" };
      }
    case "faith":
      // Also a full fit when faith matters to neither, but saying so would
      // reveal an answer they never agreed to show.
      return shownFaith(other.profile)?.faith === me.profile.faith?.faith
        ? { code: "sameFaith" }
        : null;
    case "timeline":
      return { code: "similarTimeline" };
    case "languages":
      return {
        code: "sharedLanguages",
        languages: sharedLanguages(me, other),
      };
    case "family":
      return { code: "similarFamilyInvolvement" };
    case "relocation":
      return me.profile.country === other.profile.country
        ? { code: "sameCountry" }
        : { code: "willingToRelocate" };
  }
}

/**
 * Two or three things these people have in common, strongest first. They must
 * already have passed the filters, which is what makes the last two always true.
 */
export function getReasons(me: MatchPerson, other: MatchPerson): Reason[] {
  const reasons = FACTORS.filter((factor) => getFit(factor, me, other) === 1)
    .map((factor) => reasonFor(factor, me, other))
    .filter((reason) => reason !== null)
    .slice(0, MAX_REASONS);

  const alwaysTrue: Reason[] = [{ code: "agesFit" }, { code: "locationsFit" }];
  return reasons.concat(
    alwaysTrue.slice(0, Math.max(0, MIN_REASONS - reasons.length)),
  );
}
