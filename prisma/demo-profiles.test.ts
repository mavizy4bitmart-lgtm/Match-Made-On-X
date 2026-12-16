import { describe, expect, it } from "vitest";
import { Faith, Gender } from "@/generated/prisma/enums";
import {
  aboutSchema,
  basicsSchema,
  faithSchema,
  familySchema,
  preferencesSchema,
  seekingSchema,
} from "@/lib/profile/validation";
import { findGateFailures } from "@/lib/readiness/gate";
import { DEMO_PROFILES } from "./demo-profiles";

const yesNo = (value: boolean) => (value ? "YES" : "NO");

describe("demo profiles", () => {
  it.each(DEMO_PROFILES)(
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

  it.each(DEMO_PROFILES)("$id is clearly fake", ({ id, plain }) => {
    expect(id).toMatch(/^demo-\d\d$/);
    expect(plain.displayName).toMatch(/^Demo /);
    expect(plain.aboutMe).toContain("demo profile, not a real person");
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
