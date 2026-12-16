import { findGateFailures, type GateFailure } from "./gate";
import type { ReadinessAnswers } from "./validation";

export const RETAKE_AFTER_DAYS = 30;
export const RECONFIRM_AFTER_MONTHS = 12;

const DAY_MS = 24 * 60 * 60 * 1000;

export type SavedAnswers = ReadinessAnswers & { answeredAt: Date };

export type ReadinessStatus =
  | { status: "unanswered" }
  /** Passed. The only status that may enter matching. */
  | { status: "ready" }
  /** Passed, but too long ago. */
  | { status: "reconfirm" }
  /** Didn't pass, and can't answer again yet. */
  | { status: "waiting"; failures: GateFailure[]; retakeAt: Date }
  | { status: "mayRetake"; failures: GateFailure[] };

export function getReadiness(
  saved: SavedAnswers | null,
  now: Date = new Date(),
): ReadinessStatus {
  if (!saved) return { status: "unanswered" };

  const failures = findGateFailures(saved);
  if (failures.length > 0) {
    const retakeAt = new Date(
      saved.answeredAt.getTime() + RETAKE_AFTER_DAYS * DAY_MS,
    );
    return now < retakeAt
      ? { status: "waiting", failures, retakeAt }
      : { status: "mayRetake", failures };
  }
  return now < reconfirmAt(saved.answeredAt)
    ? { status: "ready" }
    : { status: "reconfirm" };
}

/** The same date a year later. JavaScript turns a missing Feb 29 into Mar 1. */
function reconfirmAt(answeredAt: Date): Date {
  const date = new Date(answeredAt);
  date.setUTCMonth(date.getUTCMonth() + RECONFIRM_AFTER_MONTHS);
  return date;
}
