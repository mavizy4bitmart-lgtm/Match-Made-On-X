import { describe, expect, it } from "vitest";
import type { z } from "zod";
import messages from "../../../messages/en.json";
import { LIMITS } from "./options";
import {
  aboutSchema,
  basicsSchema,
  dealBreakersSchema,
  faithSchema,
  familySchema,
  preferencesSchema,
  PROFILE_FIELD_ERRORS,
  seekingSchema,
  toProfileFieldErrors,
} from "./validation";

function errorsOf(schema: z.ZodType, input: unknown) {
  const result = schema.safeParse(input);
  return result.success ? {} : toProfileFieldErrors(result.error);
}

const basics = {
  displayName: "Amara",
  gender: "WOMAN",
  country: "NG",
  city: "Lagos",
  languages: ["en", "yo"],
};
const basicsErrors = (changes: object) =>
  errorsOf(basicsSchema, { ...basics, ...changes });

describe("basics", () => {
  it("accepts valid answers unchanged", () => {
    expect(basicsSchema.parse(basics)).toEqual(basics);
  });

  it("reports every missing answer at once", () => {
    expect(errorsOf(basicsSchema, {})).toEqual({
      displayName: "textRequired",
      gender: "choiceRequired",
      country: "choiceRequired",
      city: "textRequired",
      languages: "choiceRequired",
    });
  });

  it("drops fields that aren't part of the section, such as a user ID", () => {
    expect(
      basicsSchema.parse({ ...basics, userId: "someone-else", aboutMe: "x" }),
    ).toEqual(basics);
  });

  it.each([
    "李小龙",
    "محمد",
    "O'Brien-Smith",
    "José",
    "अमिताभ",
    "می‌خواهم", // a zero-width character Persian spelling needs
    "X",
  ])("accepts the name %j", (displayName) => {
    expect(basicsSchema.parse({ ...basics, displayName }).displayName).toBe(
      displayName.normalize("NFC"),
    );
  });

  it.each([
    ["", "textRequired"],
    ["   ", "textRequired"],
    ["two\nlines", "textInvalid"],
    ["null\u0000byte", "textInvalid"],
    ["reversed‮text", "textInvalid"],
    ["​", "textInvalid"],
    ["...", "textInvalid"],
  ])("rejects the name %j", (displayName, error) => {
    expect(basicsErrors({ displayName })).toEqual({ displayName: error });
  });

  it("limits the name by whole characters, not storage size", () => {
    const rare = "𠮷"; // one character that JavaScript counts as two
    expect(basicsErrors({ displayName: rare.repeat(50) })).toEqual({});
    expect(basicsErrors({ displayName: rare.repeat(51) })).toEqual({
      displayName: "textTooLong",
    });
  });

  it.each([
    "São Paulo",
    "東京",
    "6th of October City",
    "St. John's",
    "Île-de-France",
  ])("accepts the city %j", (city) => {
    expect(basicsErrors({ city })).toEqual({});
  });

  it.each([
    "51.5074, -0.1278",
    "London SW1A 1AA",
    "10115 Berlin",
    "221 Baker Street",
    "Flat 2, 14 High Street",
    "القاهرة ١١٥١١",
  ])("rejects an exact place: %j", (city) => {
    expect(basicsErrors({ city })).toEqual({ city: "cityInvalid" });
  });

  it("rejects codes that aren't in the lists", () => {
    expect(
      basicsErrors({ gender: "woman", country: "ZZ", languages: ["xx"] }),
    ).toEqual({
      gender: "choiceRequired",
      country: "choiceRequired",
      languages: "invalid",
    });
  });

  it("removes repeated languages and limits how many there are", () => {
    expect(
      basicsSchema.parse({ ...basics, languages: ["en", "en"] }).languages,
    ).toEqual(["en"]);
    const languages = "en fr es de it pt nl pl ru tr ar".split(" ");
    expect(basicsErrors({ languages })).toEqual({
      languages: "tooManyChoices",
    });
    expect(basicsErrors({ languages: languages.slice(1) })).toEqual({});
  });
});

describe("who they want to meet", () => {
  it("accepts any combination, and needs at least one", () => {
    const genders = ["WOMAN", "MAN", "NON_BINARY"];
    expect(seekingSchema.parse({ genders })).toEqual({ genders });
    expect(errorsOf(seekingSchema, { genders: [] })).toEqual({
      genders: "choiceRequired",
    });
  });
});

describe("faith", () => {
  it("treats every answer as optional", () => {
    const nothing = {
      faith: null,
      faithOther: null,
      importance: null,
      acceptedFaiths: [],
    };
    expect(faithSchema.parse({})).toEqual(nothing);
    expect(
      faithSchema.parse({ faith: "", faithOther: "", importance: "" }),
    ).toEqual(nothing);
  });

  it("needs a description for Other", () => {
    expect(errorsOf(faithSchema, { faith: "OTHER", faithOther: " " })).toEqual({
      faithOther: "textRequired",
    });
    expect(
      faithSchema.parse({ faith: "OTHER", faithOther: "Druze" }).faithOther,
    ).toBe("Druze");
  });

  it("drops a description that no longer applies", () => {
    expect(
      faithSchema.parse({ faith: "SIKH", faithOther: "Druze" }).faithOther,
    ).toBeNull();
  });

  it("rejects unknown codes", () => {
    expect(
      errorsOf(faithSchema, {
        faith: "x",
        importance: "x",
        acceptedFaiths: ["x"],
      }),
    ).toEqual({
      faith: "invalid",
      importance: "invalid",
      acceptedFaiths: "invalid",
    });
  });
});

describe("family and future", () => {
  it("reads yes and no as true and false", () => {
    const family = {
      relationshipHistory: "WIDOWED",
      hasChildren: "NO",
      wantsChildren: "OPEN",
      willingToRelocate: "MAYBE",
    };
    expect(familySchema.parse(family)).toEqual({
      ...family,
      hasChildren: false,
    });
    expect(
      familySchema.parse({ ...family, hasChildren: "YES" }).hasChildren,
    ).toBe(true);
  });

  it("needs every answer", () => {
    expect(errorsOf(familySchema, {})).toEqual({
      relationshipHistory: "choiceRequired",
      hasChildren: "choiceRequired",
      wantsChildren: "choiceRequired",
      willingToRelocate: "choiceRequired",
    });
  });
});

describe("about", () => {
  const about = { aboutMe: "Hello", lookingFor: "Someone kind" };

  it("leaves education and occupation optional", () => {
    expect(aboutSchema.parse(about)).toEqual({
      ...about,
      education: null,
      occupation: null,
    });
  });

  it("keeps line breaks, and counts each as one character", () => {
    expect(aboutSchema.parse({ ...about, aboutMe: "a\r\nb" }).aboutMe).toBe(
      "a\nb",
    );
    const full = "a\r\n".repeat(LIMITS.longText / 2 - 1) + "ab";
    expect(errorsOf(aboutSchema, { ...about, aboutMe: full })).toEqual({});
    expect(errorsOf(aboutSchema, { ...about, aboutMe: `${full}c` })).toEqual({
      aboutMe: "textTooLong",
    });
  });

  it("needs both texts", () => {
    expect(errorsOf(aboutSchema, { aboutMe: "\n" })).toEqual({
      aboutMe: "textRequired",
      lookingFor: "textRequired",
    });
  });
});

describe("match preferences", () => {
  const preferences = { ageMin: "25", ageMax: "40", searchArea: "MY_REGION" };

  it("reads ages as numbers", () => {
    expect(preferencesSchema.parse(preferences)).toEqual({
      ageMin: 25,
      ageMax: 40,
      searchArea: "MY_REGION",
    });
  });

  it("needs every answer", () => {
    expect(errorsOf(preferencesSchema, {})).toEqual({
      ageMin: "ageInvalid",
      ageMax: "ageInvalid",
      searchArea: "choiceRequired",
    });
  });

  it.each(["", "17", "121", "25.5", "-30", "1e2", "0x20", "thirty"])(
    "rejects %j as an age",
    (ageMin) => {
      expect(
        errorsOf(preferencesSchema, { ...preferences, ageMin, ageMax: "120" }),
      ).toEqual({ ageMin: "ageInvalid" });
    },
  );

  it("accepts one exact age, but not a reversed range", () => {
    const range = (ageMin: string, ageMax: string) =>
      errorsOf(preferencesSchema, { ...preferences, ageMin, ageMax });
    expect(range("18", "18")).toEqual({});
    expect(range("41", "40")).toEqual({ ageMax: "ageRangeInvalid" });
  });
});

describe("deal-breakers", () => {
  it("has none by default", () => {
    expect(dealBreakersSchema.parse({})).toEqual({
      acceptedCountries: [],
      acceptedLanguages: [],
      acceptedRelationshipHistories: [],
      acceptedHasChildren: null,
      acceptedWantsChildren: [],
      acceptedWillingToRelocate: [],
    });
  });

  it('keeps "no" apart from "no preference"', () => {
    const read = (acceptedHasChildren: string) =>
      dealBreakersSchema.parse({ acceptedHasChildren }).acceptedHasChildren;
    expect(read("NO")).toBe(false);
    expect(read("YES")).toBe(true);
    expect(read("")).toBeNull();
  });

  it("accepts several answers for one field", () => {
    const acceptedWantsChildren = ["YES", "OPEN"];
    expect(
      dealBreakersSchema.parse({ acceptedWantsChildren }).acceptedWantsChildren,
    ).toEqual(acceptedWantsChildren);
  });
});

it("has text for every field error", () => {
  expect(Object.keys(messages.Profile.fieldErrors).sort()).toEqual(
    [...PROFILE_FIELD_ERRORS].sort(),
  );
});
