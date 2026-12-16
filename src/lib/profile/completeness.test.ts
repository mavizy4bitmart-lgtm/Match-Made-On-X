import { describe, expect, it } from "vitest";
import { getCompleteness } from "./completeness";
import { completeProfile } from "./test-profile";

describe("getCompleteness", () => {
  it("starts at zero before anything is saved", () => {
    expect(getCompleteness(null)).toMatchObject({
      answered: 0,
      total: 12,
      isComplete: false,
      sections: { basics: "toDo", faith: "optional" },
    });
  });

  it("is complete without faith, deal-breakers, education, or occupation", () => {
    expect(getCompleteness(completeProfile)).toEqual({
      answered: 12,
      total: 12,
      isComplete: true,
      sections: {
        basics: "done",
        seeking: "done",
        faith: "optional",
        family: "done",
        about: "done",
        "deal-breakers": "optional",
      },
    });
  });

  it.each([
    ["displayName", null, "basics"],
    ["gender", null, "basics"],
    ["country", null, "basics"],
    ["city", null, "basics"],
    ["languages", [], "basics"],
    ["seeking", null, "seeking"],
    ["relationshipHistory", null, "family"],
    ["hasChildren", null, "family"],
    ["wantsChildren", null, "family"],
    ["willingToRelocate", null, "family"],
    ["aboutMe", null, "about"],
    ["lookingFor", null, "about"],
  ] as const)("is incomplete without %s", (field, empty, section) => {
    const result = getCompleteness({ ...completeProfile, [field]: empty });
    expect(result).toMatchObject({ answered: 11, isComplete: false });
    expect(result.sections[section]).toBe("toDo");
  });
});
