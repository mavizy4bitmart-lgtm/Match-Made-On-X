import { createHash } from "node:crypto";
import {
  FaithImportance,
  FamilyInvolvement,
  type MarriageTimeline,
} from "@/generated/prisma/enums";
import type { MatchPerson } from "./person";

/** How well two people fit on one factor: fully, partly, or not at all. */
type Level = 1 | 0.5 | 0;

/** Null means we can't tell, so the factor is left out of the score. */
type Fit = Level | null;

/** Must give the same answer whichever person comes first. */
type Compare = (a: MatchPerson, b: MatchPerson) => Fit;

/**
 * How much each factor counts, out of 100. `docs/decisions.md` has the reasons.
 * Never add photos, popularity, or activity.
 */
export const WEIGHTS = {
  children: 25,
  faith: 25,
  timeline: 15,
  languages: 15,
  family: 10,
  relocation: 10,
};

export type Factor = keyof typeof WEIGHTS;

/** Strongest first. Reasons are shown in this order. */
export const FACTORS = Object.keys(WEIGHTS) as Factor[];

const DATED_TIMELINES: MarriageTimeline[] = [
  "WITHIN_1_YEAR",
  "ONE_TO_TWO_YEARS",
  "TWO_TO_THREE_YEARS",
];
const FAMILY_LEVELS = Object.values(FamilyInvolvement);
const IMPORTANCE_LEVELS = Object.values(FaithImportance);

const COMPARE: Record<Factor, Compare> = {
  children: ({ profile: a }, { profile: b }) => {
    if (a.wantsChildren === b.wantsChildren) return 1;
    return a.wantsChildren === "OPEN" || b.wantsChildren === "OPEN" ? 0.5 : 0;
  },

  faith: compareFaith,

  timeline: ({ readiness: a }, { readiness: b }) => {
    if (a.marriageTimeline === b.marriageTimeline) return 1;
    if (
      a.marriageTimeline === "NO_SET_TIMELINE" ||
      b.marriageTimeline === "NO_SET_TIMELINE"
    ) {
      return 0.5;
    }
    return closeness(DATED_TIMELINES, a.marriageTimeline, b.marriageTimeline);
  },

  languages: (a, b) => (sharedLanguages(a, b).length > 0 ? 1 : 0),

  family: ({ readiness: a }, { readiness: b }) =>
    closeness(FAMILY_LEVELS, a.familyInvolvement, b.familyInvolvement),

  relocation: ({ profile: a }, { profile: b }) => {
    if (a.country === b.country) return 1;
    const answers = [a.willingToRelocate, b.willingToRelocate];
    if (answers.includes("YES")) return 1;
    return answers.includes("MAYBE") ? 0.5 : 0;
  },
};

/**
 * Beliefs are only ever the same or different: none ranks above another, and
 * none counts as close to another. Someone who hasn't shared theirs loses
 * nothing, so that consenting to share it stays a free choice.
 */
function compareFaith(
  { profile: { faith: a } }: MatchPerson,
  { profile: { faith: b } }: MatchPerson,
): Fit {
  if (!a?.faith || !b?.faith) return null;
  // Two people who wrote their own words may or may not mean the same thing.
  if (a.faith === "OTHER" && b.faith === "OTHER") return null;
  if (a.faith === b.faith) return 1;

  // The person it matters more to decides how much the difference counts.
  const highest = Math.max(
    ...[a, b].map(({ importance }) =>
      importance ? IMPORTANCE_LEVELS.indexOf(importance) : -1,
    ),
  );
  switch (IMPORTANCE_LEVELS[highest]) {
    case "NOT_IMPORTANT":
      return 1;
    case "SOMEWHAT":
      return 0.5;
    case "VERY":
      return 0;
    default:
      return null;
  }
}

/** 1 for the same step on a scale of three, 0.5 for the next one, 0 beyond that. */
function closeness<T>(scale: T[], a: T, b: T): Level {
  const steps = Math.abs(scale.indexOf(a) - scale.indexOf(b));
  if (steps === 0) return 1;
  return steps === 1 ? 0.5 : 0;
}

export function sharedLanguages(a: MatchPerson, b: MatchPerson): string[] {
  return a.profile.languages.filter((l) => b.profile.languages.includes(l));
}

export function getFit(factor: Factor, a: MatchPerson, b: MatchPerson): Fit {
  return COMPARE[factor](a, b);
}

/** From 0 to 100, and the same in both directions. Only for ranking: people never see it. */
export function getScore(a: MatchPerson, b: MatchPerson): number {
  let earned = 0;
  let possible = 0;
  for (const factor of FACTORS) {
    const fit = getFit(factor, a, b);
    if (fit === null) continue;
    earned += WEIGHTS[factor] * fit;
    possible += WEIGHTS[factor];
  }
  return Math.round((100 * earned) / possible);
}

/**
 * Settles equal scores, the same way for both people every time. Sorting by ID
 * or sign-up date would put the same people first for everyone; this doesn't.
 */
export function tieBreaker(idA: string, idB: string): string {
  return createHash("sha256")
    .update(JSON.stringify([idA, idB].sort()))
    .digest("hex");
}

/** Best first: by score, then by `tieBreaker`. */
export function rank(
  me: MatchPerson,
  candidates: MatchPerson[],
): MatchPerson[] {
  return candidates
    .map((person) => ({
      person,
      score: getScore(me, person),
      tie: tieBreaker(me.id, person.id),
    }))
    .sort((a, b) => b.score - a.score || (a.tie < b.tie ? -1 : 1))
    .map(({ person }) => person);
}
