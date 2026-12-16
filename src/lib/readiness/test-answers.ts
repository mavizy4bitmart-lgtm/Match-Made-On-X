import type { ReadinessAnswers } from "./validation";

/** For unit tests: answers that pass the gate. */
export const passingAnswers: ReadinessAnswers = {
  currentStatus: "SINGLE",
  relationshipGoal: "MARRIAGE",
  marriageTimeline: "ONE_TO_TWO_YEARS",
  readyForExclusivity: true,
  familyInvolvement: "SOMEWHAT",
  premaritalCounseling: "MAYBE",
  acceptsStandards: true,
};
