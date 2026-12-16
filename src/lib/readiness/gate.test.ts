import { describe, expect, it } from "vitest";
import { findGateFailures } from "./gate";
import { QUESTIONS } from "./options";
import { passingAnswers } from "./test-answers";

describe("answers that pass", () => {
  it.each(["MARRIAGE", "LONG_TERM"] as const)(
    "single, exclusive, agreeing, and looking for %s",
    (relationshipGoal) => {
      expect(findGateFailures({ ...passingAnswers, relationshipGoal })).toEqual(
        [],
      );
    },
  );

  it.each([
    ...QUESTIONS.marriageTimeline.map((marriageTimeline) => ({
      marriageTimeline,
    })),
    ...QUESTIONS.familyInvolvement.map((familyInvolvement) => ({
      familyInvolvement,
    })),
    ...QUESTIONS.premaritalCounseling.map((premaritalCounseling) => ({
      premaritalCounseling,
    })),
  ])("%o never matters", (answer) => {
    expect(findGateFailures({ ...passingAnswers, ...answer })).toEqual([]);
  });
});

describe("answers that fail", () => {
  it.each([
    [{ currentStatus: "SEPARATED" }, "separated"],
    [{ currentStatus: "OTHER" }, "notFree"],
    [{ relationshipGoal: "NOT_SURE" }, "notSure"],
    [{ readyForExclusivity: false }, "notExclusive"],
    [{ acceptsStandards: false }, "standardsNotAccepted"],
  ] as const)("%o alone gives the reason %s", (answer, reason) => {
    expect(findGateFailures({ ...passingAnswers, ...answer })).toEqual([
      reason,
    ]);
  });

  it("gives every reason, not only the first", () => {
    expect(
      findGateFailures({
        ...passingAnswers,
        currentStatus: "SEPARATED",
        relationshipGoal: "NOT_SURE",
        readyForExclusivity: false,
        acceptsStandards: false,
      }),
    ).toEqual(["separated", "notSure", "notExclusive", "standardsNotAccepted"]);
  });
});
