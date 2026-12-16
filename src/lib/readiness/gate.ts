import type { ReadinessAnswers } from "./validation";

/** Each code is a key under `Readiness.reasons` in the messages files. */
export const GATE_FAILURES = [
  "separated",
  "notFree",
  "notSure",
  "notExclusive",
  "standardsNotAccepted",
] as const;

export type GateFailure = (typeof GATE_FAILURES)[number];

/**
 * Every reason these answers keep someone out of matching. None means they pass.
 *
 * This is a yes-or-no rule and must stay apart from matching scores. Timeline,
 * family involvement, and counseling are deliberately not part of it.
 */
export function findGateFailures(answers: ReadinessAnswers): GateFailure[] {
  const failures: GateFailure[] = [];
  // Separated people are usually still legally married. They get their own
  // reason because, unlike the rest of OTHER, their situation is often temporary.
  if (answers.currentStatus === "SEPARATED") failures.push("separated");
  else if (answers.currentStatus !== "SINGLE") failures.push("notFree");

  if (
    answers.relationshipGoal !== "MARRIAGE" &&
    answers.relationshipGoal !== "LONG_TERM"
  ) {
    failures.push("notSure");
  }
  if (!answers.readyForExclusivity) failures.push("notExclusive");
  if (!answers.acceptsStandards) failures.push("standardsNotAccepted");
  return failures;
}
