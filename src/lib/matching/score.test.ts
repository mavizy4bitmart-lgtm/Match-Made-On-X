import { describe, expect, it } from "vitest";
import {
  Faith,
  FaithImportance,
  FamilyInvolvement,
  MarriageTimeline,
  WantsChildren,
  WillingToRelocate,
} from "@/generated/prisma/enums";
import type { MatchPerson } from "./person";
import { FACTORS, getFit, getScore, rank, tieBreaker, WEIGHTS } from "./score";
import { believes, man, woman } from "./test-people";

describe("factors", () => {
  it("have weights that add up to 100", () => {
    expect(Object.values(WEIGHTS).reduce((sum, w) => sum + w, 0)).toBe(100);
  });

  it.each([
    ["YES", "YES", 1],
    ["NO", "NO", 1],
    ["OPEN", "OPEN", 1],
    ["YES", "OPEN", 0.5],
    ["NO", "OPEN", 0.5],
    ["YES", "NO", 0],
  ] as const)("children: %s and %s", (hers, his, fit) => {
    const she = woman({ profile: { wantsChildren: hers } });
    const he = man({ profile: { wantsChildren: his } });
    expect(getFit("children", she, he)).toBe(fit);
  });

  it.each([
    ["WITHIN_1_YEAR", "WITHIN_1_YEAR", 1],
    ["WITHIN_1_YEAR", "ONE_TO_TWO_YEARS", 0.5],
    ["WITHIN_1_YEAR", "TWO_TO_THREE_YEARS", 0],
    ["NO_SET_TIMELINE", "TWO_TO_THREE_YEARS", 0.5],
    ["NO_SET_TIMELINE", "WITHIN_1_YEAR", 0.5],
    ["NO_SET_TIMELINE", "NO_SET_TIMELINE", 1],
  ] as const)("timeline: %s and %s", (hers, his, fit) => {
    const she = woman({ readiness: { marriageTimeline: hers } });
    const he = man({ readiness: { marriageTimeline: his } });
    expect(getFit("timeline", she, he)).toBe(fit);
  });

  it.each([
    ["VERY", "VERY", 1],
    ["VERY", "SOMEWHAT", 0.5],
    ["VERY", "NOT_INVOLVED", 0],
  ] as const)("family: %s and %s", (hers, his, fit) => {
    const she = woman({ readiness: { familyInvolvement: hers } });
    const he = man({ readiness: { familyInvolvement: his } });
    expect(getFit("family", she, he)).toBe(fit);
  });

  it("languages: one in common is as good as several", () => {
    const he = man({ profile: { languages: ["en", "fr", "yo"] } });
    const fit = (...languages: string[]) =>
      getFit("languages", woman({ profile: { languages } }), he);
    expect(fit("en")).toBe(1);
    expect(fit("yo", "fr")).toBe(1);
    expect(fit("sw")).toBe(0);
  });

  it.each([
    ["NG", "NO", "NO", 1],
    ["GH", "YES", "NO", 1],
    ["GH", "MAYBE", "YES", 1],
    ["GH", "MAYBE", "NO", 0.5],
  ] as const)("relocation: NG and %s, %s and %s", (country, hers, his, fit) => {
    const she = woman({ profile: { willingToRelocate: hers } });
    const he = man({ profile: { country, willingToRelocate: his } });
    expect(getFit("relocation", she, he)).toBe(fit);
  });
});

describe("faith", () => {
  const fit = (
    hers: ReturnType<typeof believes>,
    his: ReturnType<typeof believes>,
  ) =>
    getFit(
      "faith",
      woman({ profile: { faith: hers } }),
      man({ profile: { faith: his } }),
    );

  it("is judged by the person it matters more to", () => {
    const sikh = (importance: FaithImportance | null) =>
      believes("SIKH", { importance });
    const atheist = (importance: FaithImportance | null) =>
      believes("ATHEIST", { importance });
    expect(fit(sikh("NOT_IMPORTANT"), atheist("NOT_IMPORTANT"))).toBe(1);
    expect(fit(sikh("NOT_IMPORTANT"), atheist("SOMEWHAT"))).toBe(0.5);
    expect(fit(sikh("VERY"), atheist("NOT_IMPORTANT"))).toBe(0);
    expect(fit(sikh("VERY"), atheist(null))).toBe(0);
  });

  it("is left out when we can't tell", () => {
    const hindu = believes("HINDU", { importance: "VERY" });
    expect(fit(hindu, null)).toBeNull();
    expect(fit(hindu, believes(null, { importance: "VERY" }))).toBeNull();
    expect(fit(believes("OTHER"), believes("OTHER"))).toBeNull();
    expect(fit(believes("HINDU"), believes("JAIN"))).toBeNull();
  });

  it("treats every belief the same way", () => {
    const beliefs = Object.values(Faith).filter((f) => f !== "OTHER");
    for (const a of beliefs) {
      for (const b of beliefs) {
        const one = believes(a, { importance: "SOMEWHAT" });
        const two = believes(b, { importance: "SOMEWHAT" });
        expect(fit(one, two), `${a} and ${b}`).toBe(a === b ? 1 : 0.5);
      }
    }
  });

  it("counts a hidden faith, as its owner agreed", () => {
    expect(fit(believes("JAIN"), believes("JAIN", { hidden: true }))).toBe(1);
  });
});

describe("the score", () => {
  it("matches the worked example in docs/decisions.md", () => {
    const she = woman({
      profile: {
        wantsChildren: "YES",
        faith: believes("CHRISTIAN", { importance: "SOMEWHAT" }),
      },
      readiness: { marriageTimeline: "WITHIN_1_YEAR" },
    });
    const he = man({
      profile: {
        wantsChildren: "YES",
        faith: believes("BUDDHIST", { importance: "NOT_IMPORTANT" }),
      },
      readiness: { marriageTimeline: "ONE_TO_TWO_YEARS" },
    });
    expect(getScore(she, he)).toBe(80);
  });

  it("takes nothing off for not sharing a faith", () => {
    const devout = believes("MUSLIM", { importance: "VERY" });
    const she = woman({ profile: { faith: devout } });
    expect(getScore(she, man({ profile: { faith: null } }))).toBe(100);
    expect(getScore(she, man({ profile: { faith: devout } }))).toBe(100);
  });

  it("is the same in both directions, for every mix of answers", () => {
    const pick = <T>(options: T[], n: number) => options[n % options.length];
    const people: MatchPerson[] = Array.from({ length: 150 }, (_, i) =>
      (i % 2 ? man : woman)({
        id: `person-${i}`,
        profile: {
          country: pick(["NG", "GH", "JP"], i),
          languages: pick([["en"], ["fr", "en"], ["ja"], ["yo", "fr"]], i),
          wantsChildren: pick(Object.values(WantsChildren), i + (i >> 2)),
          willingToRelocate: pick(Object.values(WillingToRelocate), i >> 1),
          faith: pick(
            [
              null,
              believes(pick(Object.values(Faith), i), {
                importance: pick(
                  [null, ...Object.values(FaithImportance)],
                  i >> 2,
                ),
              }),
            ],
            i >> 1,
          ),
        },
        readiness: {
          marriageTimeline: pick(Object.values(MarriageTimeline), i >> 1),
          familyInvolvement: pick(Object.values(FamilyInvolvement), i >> 2),
        },
      }),
    );
    const scores = new Set<number>();
    for (const a of people) {
      for (const b of people) {
        for (const factor of FACTORS) {
          expect(getFit(factor, a, b)).toBe(getFit(factor, b, a));
        }
        const score = getScore(a, b);
        expect(score).toBe(getScore(b, a));
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
        scores.add(score);
      }
    }
    // Otherwise the loop above would prove little.
    expect(scores.size).toBeGreaterThan(20);
  });
});

describe("ranking", () => {
  const ids = (people: MatchPerson[]) => people.map(({ id }) => id);

  it("puts the higher score first", () => {
    const worse = man({ id: "worse", profile: { wantsChildren: "NO" } });
    const better = man({ id: "better", profile: { wantsChildren: "OPEN" } });
    expect(ids(rank(woman(), [worse, better]))).toEqual(["better", "worse"]);
  });

  it("settles ties the same way every time, whatever order they arrive in", () => {
    const tied = Array.from({ length: 20 }, (_, i) => man({ id: `man-${i}` }));
    const ranked = ids(rank(woman(), tied));
    expect(ids(rank(woman(), tied.toReversed()))).toEqual(ranked);
    // Not simply by ID, which would favour the same people everywhere.
    const forSomeoneElse = ids(rank(woman({ id: "another woman" }), tied));
    expect(forSomeoneElse).not.toEqual(ranked);
  });

  it("uses one tie-breaker for both people, fixed forever", () => {
    expect(tieBreaker("a", "b")).toBe(tieBreaker("b", "a"));
    expect(tieBreaker("a", "b").slice(0, 8)).toBe("0473ef2d");
    // The separator matters: these are different pairs.
    expect(tieBreaker("ab", "c")).not.toBe(tieBreaker("a", "bc"));
  });
});
