import type { OwnProfile } from "./profile";
import { type Section, SECTIONS } from "./options";

type ReadAnswer = (profile: OwnProfile) => unknown;

/**
 * The answers someone must give before using the app. Faith is deliberately
 * not here: nobody has to share it, and withdrawing consent must not lock them out.
 */
const REQUIRED: Record<Section, ReadAnswer[]> = {
  basics: [
    (profile) => profile.displayName,
    (profile) => profile.gender,
    (profile) => profile.country,
    (profile) => profile.city,
    (profile) => profile.languages,
  ],
  seeking: [(profile) => profile.seeking?.genders],
  faith: [],
  family: [
    (profile) => profile.relationshipHistory,
    (profile) => profile.hasChildren,
    (profile) => profile.wantsChildren,
    (profile) => profile.willingToRelocate,
  ],
  about: [(profile) => profile.aboutMe, (profile) => profile.lookingFor],
  preferences: [
    (profile) => profile.ageMin,
    (profile) => profile.ageMax,
    (profile) => profile.searchArea,
  ],
  "deal-breakers": [],
};

export type SectionStatus = "done" | "toDo" | "optional";

export interface Completeness {
  answered: number;
  total: number;
  isComplete: boolean;
  sections: Record<Section, SectionStatus>;
}

/** `false` is an answer: it means "no". */
function isAnswered(answer: unknown): boolean {
  return Array.isArray(answer)
    ? answer.length > 0
    : answer !== null && answer !== undefined && answer !== "";
}

export function getCompleteness(profile: OwnProfile | null): Completeness {
  const countAnswered = (section: Section) =>
    profile
      ? REQUIRED[section].filter((read) => isAnswered(read(profile))).length
      : 0;
  const statusOf = (section: Section): SectionStatus => {
    const total = REQUIRED[section].length;
    if (total === 0) return "optional";
    return countAnswered(section) === total ? "done" : "toDo";
  };

  const answered = SECTIONS.reduce((sum, s) => sum + countAnswered(s), 0);
  const total = SECTIONS.reduce((sum, s) => sum + REQUIRED[s].length, 0);
  return {
    answered,
    total,
    isComplete: answered === total,
    sections: {
      basics: statusOf("basics"),
      seeking: statusOf("seeking"),
      faith: statusOf("faith"),
      family: statusOf("family"),
      about: statusOf("about"),
      preferences: statusOf("preferences"),
      "deal-breakers": statusOf("deal-breakers"),
    },
  };
}

/** A profile with every required answer. */
export type CompleteProfile = OwnProfile & {
  [
    Field in
      | "displayName"
      | "gender"
      | "country"
      | "city"
      | "relationshipHistory"
      | "hasChildren"
      | "wantsChildren"
      | "willingToRelocate"
      | "aboutMe"
      | "lookingFor"
      | "ageMin"
      | "ageMax"
      | "searchArea"
      | "seeking"
  ]: NonNullable<OwnProfile[Field]>;
};

export function isComplete(
  profile: OwnProfile | null,
): profile is CompleteProfile {
  return getCompleteness(profile).isComplete;
}
