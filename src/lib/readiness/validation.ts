import { z } from "zod";
import { firstFieldErrors } from "@/lib/field-errors";
import { type Question, QUESTIONS } from "./options";

/** Each code is a key under `Readiness.fieldErrors` in the messages files. */
const READINESS_FIELD_ERRORS = ["choiceRequired"] as const;

export type ReadinessFieldErrors = Partial<
  Record<string, (typeof READINESS_FIELD_ERRORS)[number]>
>;

const choice = <const T extends readonly string[]>(options: T) =>
  z.enum(options, { error: READINESS_FIELD_ERRORS[0] });

const yesNo = choice(QUESTIONS.readyForExclusivity).transform(
  (value) => value === "YES",
);

export const readinessSchema = z.object({
  currentStatus: choice(QUESTIONS.currentStatus),
  relationshipGoal: choice(QUESTIONS.relationshipGoal),
  marriageTimeline: choice(QUESTIONS.marriageTimeline),
  readyForExclusivity: yesNo,
  familyInvolvement: choice(QUESTIONS.familyInvolvement),
  premaritalCounseling: choice(QUESTIONS.premaritalCounseling),
  acceptsStandards: yesNo,
});

export type ReadinessAnswers = z.infer<typeof readinessSchema>;

export function toReadinessFieldErrors(
  error: z.ZodError,
): ReadinessFieldErrors {
  return firstFieldErrors(error, READINESS_FIELD_ERRORS, "choiceRequired");
}

/** Saved answers the way the form sends them, to fill it in. */
export function toReadinessFormValues(
  answers: ReadinessAnswers | null,
): Partial<Record<Question, string>> {
  if (!answers) return {};
  return {
    currentStatus: answers.currentStatus,
    relationshipGoal: answers.relationshipGoal,
    marriageTimeline: answers.marriageTimeline,
    readyForExclusivity: answers.readyForExclusivity ? "YES" : "NO",
    familyInvolvement: answers.familyInvolvement,
    premaritalCounseling: answers.premaritalCounseling,
    acceptsStandards: answers.acceptsStandards ? "YES" : "NO",
  };
}
