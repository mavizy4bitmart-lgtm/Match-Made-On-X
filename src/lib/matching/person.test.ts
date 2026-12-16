import { describe, expect, it } from "vitest";
import { toMatchPerson } from "./person";
import { makeAccount, NOW } from "./test-people";

describe("who is in matching", () => {
  it("includes someone with a complete profile who passed the gate", () => {
    expect(toMatchPerson(makeAccount({ age: 41 }), NOW)).toMatchObject({
      id: "a",
      age: 41,
    });
  });

  it.each([
    ["has no profile", { ...makeAccount(), profile: null }],
    ["has a profile with gaps", makeAccount({ profile: { searchArea: null } })],
    [
      "withdrew who they want to meet",
      makeAccount({ profile: { seeking: null } }),
    ],
    [
      "hasn't answered the questionnaire",
      { ...makeAccount(), readiness: null },
    ],
    [
      "failed the gate",
      makeAccount({ readiness: { currentStatus: "SEPARATED" } }),
    ],
    [
      "must reconfirm their answers",
      makeAccount({ readiness: { answeredAt: new Date("2025-06-01") } }),
    ],
  ])("leaves out someone who %s", (_why, account) => {
    expect(toMatchPerson(account, NOW)).toBeNull();
  });
});
