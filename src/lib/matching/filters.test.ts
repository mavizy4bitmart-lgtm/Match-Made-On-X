import { describe, expect, it } from "vitest";
import { areCompatible, FILTERS } from "./filters";
import type { MatchPerson } from "./person";
import { believes, man, seeking, woman } from "./test-people";

/** Checks one filter alone as well, so another one can't be what rules a pair out. */
function expectPair(
  filter: keyof typeof FILTERS,
  me: MatchPerson,
  other: MatchPerson,
  passes: boolean,
) {
  expect(FILTERS[filter](me, other), "the filter itself").toBe(passes);
  // Both orders: it must not matter whose preference it is.
  expect(areCompatible(me, other), "me and them").toBe(passes);
  expect(areCompatible(other, me), "them and me").toBe(passes);
}

it("passes two people who fit", () => {
  expect(areCompatible(woman(), man())).toBe(true);
  expect(areCompatible(man(), woman())).toBe(true);
});

it("never suggests someone to themselves", () => {
  const me = woman({ profile: { seeking: seeking("WOMAN") } });
  expect(areCompatible(me, me)).toBe(false);
});

describe("gender", () => {
  it.each([
    ["only they", "WOMAN", "NON_BINARY"],
    ["only I", "NON_BINARY", "MAN"],
  ] as const)("fails when %s would be interested", (_who, his, hers) => {
    const she = woman({ profile: { seeking: seeking(hers) } });
    const he = man({ profile: { seeking: seeking(his) } });
    expect(areCompatible(she, he)).toBe(false);
    expect(areCompatible(he, she)).toBe(false);
  });

  it("fits any two genders that want to meet each other", () => {
    const a = woman({ id: "a", profile: { seeking: seeking("WOMAN") } });
    const b = woman({ id: "b", profile: { seeking: seeking("MAN", "WOMAN") } });
    const c = woman({
      id: "c",
      profile: { gender: "NON_BINARY", seeking: seeking("WOMAN") },
    });
    expectPair("gender", a, b, true);
    expectPair("gender", a, c, false);
  });
});

describe("age", () => {
  it.each([
    [29, false],
    [30, true],
    [35, true],
    [36, false],
  ])("with a range of 30 to 35, someone aged %i: %s", (age, passes) => {
    const she = woman({ profile: { ageMin: 30, ageMax: 35 } });
    expectPair("age", she, man({ age }), passes);
  });
});

describe("where to look", () => {
  const inNigeria = (searchArea: "MY_COUNTRY" | "MY_REGION" | "ANYWHERE") =>
    woman({ profile: { country: "NG", searchArea } });

  it.each([
    ["MY_COUNTRY", "NG", true],
    ["MY_COUNTRY", "GH", false],
    ["MY_REGION", "GH", true],
    ["MY_REGION", "EG", false],
    ["ANYWHERE", "JP", true],
  ] as const)("%s, with someone in %s: %s", (area, country, passes) => {
    const he = man({ profile: { country, willingToRelocate: "YES" } });
    expectPair("searchArea", inNigeria(area), he, passes);
  });
});

describe("relocation", () => {
  it.each([
    ["NO", "NO", "GH", false],
    ["NO", "NO", "NG", true],
    ["NO", "MAYBE", "GH", true],
    ["YES", "NO", "GH", true],
  ] as const)(
    "%s and %s, living in NG and %s: %s",
    (hers, his, country, passes) => {
      const she = woman({ profile: { willingToRelocate: hers } });
      const he = man({ profile: { willingToRelocate: his, country } });
      expectPair("relocation", she, he, passes);
    },
  );
});

describe("deal-breakers", () => {
  it.each([
    [
      "countries",
      { acceptedCountries: ["GH"] },
      { country: "GH" },
      { country: "KE" },
    ],
    [
      "languages",
      { acceptedLanguages: ["fr", "yo"] },
      { languages: ["en", "yo"] },
      { languages: ["en"] },
    ],
    [
      "relationshipHistory",
      { acceptedRelationshipHistories: ["NEVER_MARRIED", "WIDOWED"] },
      { relationshipHistory: "WIDOWED" },
      { relationshipHistory: "DIVORCED" },
    ],
    [
      "hasChildren",
      { acceptedHasChildren: true },
      { hasChildren: true },
      { hasChildren: false },
    ],
    [
      "hasChildren",
      { acceptedHasChildren: false },
      { hasChildren: false },
      { hasChildren: true },
    ],
    [
      "wantsChildren",
      { acceptedWantsChildren: ["YES", "OPEN"] },
      { wantsChildren: "OPEN" },
      { wantsChildren: "NO" },
    ],
    [
      "willingToRelocate",
      { acceptedWillingToRelocate: ["YES"] },
      { willingToRelocate: "YES" },
      { willingToRelocate: "MAYBE" },
    ],
    [
      "faith",
      { faith: believes(null, { accepts: ["HINDU", "JAIN"] }) },
      { faith: believes("JAIN") },
      { faith: believes("SIKH") },
    ],
  ] as const)("%s", (filter, dealBreaker, accepted, refused) => {
    // The cast only drops `readonly`, which `as const` added to the lists.
    type Profile = NonNullable<Parameters<typeof woman>[0]>["profile"];
    const she = woman({ profile: dealBreaker as unknown as Profile });
    const he = (answer: unknown) => man({ profile: answer as Profile });

    expectPair(filter, she, he(accepted), true);
    expectPair(filter, she, he(refused), false);
    // Without the deal-breaker, the same answer is fine.
    expectPair(filter, woman(), he(refused), true);
  });

  it.each([
    ["nothing", null],
    ["only how much it matters", believes(null, { importance: "VERY" })],
    ["a faith, but keeps it hidden", believes("HINDU", { hidden: true })],
  ])("on faith rule out someone who shared %s", (_what, faith) => {
    const she = woman({
      profile: { faith: believes(null, { accepts: ["HINDU"] }) },
    });
    expectPair("faith", she, man({ profile: { faith } }), false);
    expectPair("faith", woman(), man({ profile: { faith } }), true);
  });
});
