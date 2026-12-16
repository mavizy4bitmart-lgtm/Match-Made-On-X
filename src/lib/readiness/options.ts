// The codes people can choose from. Their text is under `Readiness.options` in the
// messages files. Safe to import in the browser: it doesn't load the database client.
import {
  CurrentStatus,
  FamilyInvolvement,
  MarriageTimeline,
  PremaritalCounseling,
  RelationshipGoal,
} from "@/generated/prisma/enums";

const YES_NO = ["YES", "NO"] as const;

/** Every question and its answers, in the order people see them. All are required. */
export const QUESTIONS = {
  currentStatus: Object.values(CurrentStatus),
  relationshipGoal: Object.values(RelationshipGoal),
  marriageTimeline: Object.values(MarriageTimeline),
  readyForExclusivity: YES_NO,
  familyInvolvement: Object.values(FamilyInvolvement),
  premaritalCounseling: Object.values(PremaritalCounseling),
  acceptsStandards: YES_NO,
} as const;

export type Question = keyof typeof QUESTIONS;

export const QUESTION_NAMES = Object.keys(QUESTIONS) as Question[];

/** Each code is a key under `Readiness.standards` in the messages files. */
export const STANDARDS = [
  "honesty",
  "respect",
  "noCasualDating",
  "noMoneyRequests",
] as const;
