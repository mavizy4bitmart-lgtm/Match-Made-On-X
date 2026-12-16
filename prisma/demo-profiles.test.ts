import { describe, expect, it } from "vitest";
import { Faith, Gender } from "@/generated/prisma/enums";
import {
  aboutSchema,
  basicsSchema,
  dealBreakersSchema,
  faithSchema,
  familySchema,
  preferencesSchema,
  seekingSchema,
} from "@/lib/profile/validation";
import { areCompatible } from "@/lib/matching/filters";
import { toMatchPerson } from "@/lib/matching/person";
import { isComplete } from "@/lib/profile/completeness";
import { findGateFailures } from "@/lib/readiness/gate";
import { getReadiness } from "@/lib/readiness/status";
import { toAccount } from "./demo-account";
import {
  DEMO_LOGIN,
  DEMO_OUTSIDE_MATCHING,
  DEMO_PEOPLE,
  DEMO_PROFILES,
} from "./demo-profiles";

const yesNo = (value: boolean) => (value ? "YES" : "NO");

describe("demo profiles", () => {
  it.each([...DEMO_PROFILES, DEMO_LOGIN])(
    "$id follows the app's own rules",
    ({ plain, seeking, faith, readiness }) => {
      basicsSchema.parse(plain);
      familySchema.parse({ ...plain, hasChildren: yesNo(plain.hasChildren) });
      aboutSchema.parse(plain);
      preferencesSchema.parse({
        ...plain,
        ageMin: String(plain.ageMin),
        ageMax: String(plain.ageMax),
      });
      seekingSchema.parse(seeking);
      faithSchema.parse({
        ...faith,
        faith: faith.faith ?? "",
        faithOther: faith.faithOther ?? "",
        importance: faith.importance ?? "",
      });
      expect(findGateFailures(readiness)).toEqual([]);
    },
  );

  it("has a login with valid deal-breakers", () => {
    dealBreakersSchema.parse(DEMO_LOGIN.plain);
  });

  it.each(DEMO_PEOPLE)("$id is clearly fake", ({ id, email, plain }) => {
    expect(id).toMatch(/^demo-/);
    expect(email).toMatch(/^demo(-\d\d)?@example\.test$/);
    expect(plain.displayName).toMatch(/^Demo /);
    if (plain.aboutMe) {
      expect(plain.aboutMe).toContain("demo profile, not a real person");
    }
  });

  it("never share an ID or email", () => {
    for (const key of ["id", "email"] as const) {
      const values = new Set(DEMO_PEOPLE.map((person) => person[key]));
      expect(values.size).toBe(DEMO_PEOPLE.length);
    }
  });

  it.each(["waiting", "mayRetake", "reconfirm", "unanswered"] as const)(
    "include someone kept out of matching only by readiness: %s",
    (status) => {
      const person = DEMO_OUTSIDE_MATCHING[status];
      const account = toAccount(person);
      expect(getReadiness(account.readiness).status).toBe(status);
      expect(toMatchPerson(account)).toBeNull();

      const { readiness } = DEMO_LOGIN;
      const ready = toMatchPerson(toAccount({ ...person, readiness }))!;
      const login = toMatchPerson(toAccount(DEMO_LOGIN))!;
      expect(areCompatible(login, ready)).toBe(true);
    },
  );

  it("include someone with an unfinished profile", () => {
    const { profile } = toAccount(DEMO_OUTSIDE_MATCHING.unfinishedProfile);
    expect(isComplete(profile)).toBe(false);
  });

  it("are varied", () => {
    const distinct = (values: unknown[]) => new Set(values).size;
    expect(DEMO_PROFILES.length).toBeGreaterThanOrEqual(50);
    expect(distinct(DEMO_PROFILES.map((p) => p.id))).toBe(DEMO_PROFILES.length);
    expect(distinct(DEMO_PROFILES.map((p) => p.plain.country))).toBeGreaterThan(
      25,
    );
    const faiths = DEMO_PROFILES.map((p) => p.faith.faith);
    expect(new Set(faiths)).toEqual(new Set([...Object.values(Faith), null]));
    const genders = DEMO_PROFILES.map((p) => p.plain.gender);
    expect(new Set(genders)).toEqual(new Set(Object.values(Gender)));
  });
});
