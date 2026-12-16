import { describe, expect, it } from "vitest";
import messages from "../../../messages/en.json";
import { getReasons, REASON_CODES } from "./reasons";
import { believes, man, woman } from "./test-people";

const codes = (...pair: Parameters<typeof getReasons>) =>
  getReasons(...pair).map(({ code }) => code);

/** Differs from `woman()` on every factor, but still passes the filters. */
const nothingInCommon = {
  profile: {
    country: "JP",
    languages: ["ja"],
    wantsChildren: "YES",
    willingToRelocate: "MAYBE",
  },
  readiness: {
    marriageTimeline: "WITHIN_1_YEAR",
    familyInvolvement: "VERY",
  },
} as const;
const differentMan = (profile = {}) =>
  man({
    ...nothingInCommon,
    profile: { ...nothingInCommon.profile, languages: ["ja"], ...profile },
  });

describe("reasons", () => {
  it("all have text", () => {
    expect(Object.keys(messages.Matching.reasons).sort()).toEqual(
      [...REASON_CODES].sort(),
    );
  });

  it("are the three strongest", () => {
    expect(getReasons(woman(), man())).toEqual([
      { code: "bothOpenToChildren" },
      { code: "similarTimeline" },
      { code: "sharedLanguages", languages: ["en"] },
    ]);
  });

  it.each([
    ["YES", "bothWantChildren"],
    ["NO", "neitherWantsChildren"],
    ["OPEN", "bothOpenToChildren"],
  ] as const)("word %s on children as %s", (wantsChildren, code) => {
    const profile = { wantsChildren };
    expect(codes(woman({ profile }), man({ profile }))[0]).toBe(code);
  });

  it("are never fewer than two, even with nothing in common", () => {
    expect(codes(woman(), differentMan())).toEqual(["agesFit", "locationsFit"]);
    const speaksEnglish = differentMan({ languages: ["en"] });
    expect(codes(woman(), speaksEnglish)).toEqual([
      "sharedLanguages",
      "agesFit",
    ]);
  });

  it("say how the distance could work", () => {
    const willing = differentMan({ willingToRelocate: "YES" });
    expect(codes(woman(), willing)).toContain("willingToRelocate");
    const neighbour = differentMan({ country: "NG" });
    expect(codes(woman(), neighbour)).toContain("sameCountry");
  });
});

describe("the faith reason", () => {
  it("appears for the same faith, if the other person shows theirs", () => {
    const open = { faith: believes("SIKH") };
    const hidden = { faith: believes("SIKH", { hidden: true }) };
    const she = woman({ profile: hidden });
    const he = man({ profile: open });
    expect(codes(she, he)).toContain("sameFaith");
    // Hers is hidden, so he isn't told.
    expect(codes(he, she)).not.toContain("sameFaith");
  });

  it("never reveals that faith doesn't matter to someone", () => {
    const she = woman({
      profile: { faith: believes("SIKH", { importance: "NOT_IMPORTANT" }) },
    });
    const he = differentMan({
      faith: believes("JAIN", { importance: "NOT_IMPORTANT" }),
    });
    expect(codes(she, he)).toEqual(["agesFit", "locationsFit"]);
  });
});
