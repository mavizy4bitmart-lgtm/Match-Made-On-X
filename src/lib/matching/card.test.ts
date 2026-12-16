import { describe, expect, it } from "vitest";
import { toCard } from "./card";
import { believes, makeAccount, NOW } from "./test-people";

describe("a person's card", () => {
  it("holds only what others may see", () => {
    const account = makeAccount({
      age: 34,
      profile: { occupation: "Engineer", faith: believes("JAIN") },
    });
    // toEqual, so that a new field fails this test until someone thinks it through.
    expect(toCard(account, NOW)).toEqual({
      displayName: "Amara",
      age: 34,
      country: "NG",
      city: "Lagos",
      languages: ["en"],
      aboutMe: "Hello",
      faith: { faith: "JAIN", faithOther: null },
    });
  });

  it("gives nothing away about a hidden faith", () => {
    const faithOn = (faith: ReturnType<typeof believes>) =>
      toCard(makeAccount({ profile: { faith } }), NOW);
    expect(faithOn(believes("JAIN", { hidden: true }))).toEqual(faithOn(null));
  });

  it("isn't made from an unfinished profile", () => {
    expect(toCard({ ...makeAccount(), profile: null }, NOW)).toBeNull();
    expect(toCard(makeAccount({ profile: { city: null } }), NOW)).toBeNull();
  });
});
