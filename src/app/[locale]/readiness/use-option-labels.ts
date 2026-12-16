import { useTranslations } from "next-intl";
import type { Option } from "@/lib/profile/options";
import { type Question, QUESTIONS } from "@/lib/readiness/options";

/** The text of every answer, by question. */
export function useOptionLabels(): Record<Question, Option[]> {
  const t = useTranslations("Readiness.options");

  return {
    currentStatus: QUESTIONS.currentStatus.map((value) => ({
      value,
      label: t(`currentStatus.${value}`),
    })),
    relationshipGoal: QUESTIONS.relationshipGoal.map((value) => ({
      value,
      label: t(`relationshipGoal.${value}`),
    })),
    marriageTimeline: QUESTIONS.marriageTimeline.map((value) => ({
      value,
      label: t(`marriageTimeline.${value}`),
    })),
    readyForExclusivity: QUESTIONS.readyForExclusivity.map((value) => ({
      value,
      label: t(`readyForExclusivity.${value}`),
    })),
    familyInvolvement: QUESTIONS.familyInvolvement.map((value) => ({
      value,
      label: t(`familyInvolvement.${value}`),
    })),
    premaritalCounseling: QUESTIONS.premaritalCounseling.map((value) => ({
      value,
      label: t(`premaritalCounseling.${value}`),
    })),
    acceptsStandards: QUESTIONS.acceptsStandards.map((value) => ({
      value,
      label: t(`acceptsStandards.${value}`),
    })),
  };
}
