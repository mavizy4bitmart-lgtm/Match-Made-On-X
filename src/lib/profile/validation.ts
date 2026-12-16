import { z } from "zod";
import { MINIMUM_AGE } from "@/lib/auth/age";
import { firstFieldErrors } from "@/lib/field-errors";
import { CONSENT_SECTIONS, LIMITS, OPTIONS, SECTIONS } from "./options";
import { COUNTRY_CODES, LANGUAGE_CODES } from "./places-and-languages";

/** Each code is a key under `Profile.fieldErrors` in the messages files. */
export const PROFILE_FIELD_ERRORS = [
  "textRequired",
  "textInvalid",
  "textTooLong",
  "choiceRequired",
  "tooManyChoices",
  "cityInvalid",
  "ageInvalid",
  "ageRangeInvalid",
  "consentRequired",
  "invalid",
] as const;

export type ProfileFieldError = (typeof PROFILE_FIELD_ERRORS)[number];
export type ProfileFieldErrors = Partial<Record<string, ProfileFieldError>>;

/** Makes a misspelled code a type error. */
const code = (error: ProfileFieldError) => ({ error });

// Characters that reverse or hide the text around them, on our pages as well.
// Zero-width joiners stay allowed: Persian, Hindi, and others need them.
const TEXT_DIRECTION_OVERRIDES = /[‪-‮⁦-⁩]/;
const CONTROL_CHARACTERS = /[\p{Cc}\p{Zl}\p{Zp}]/u;
const LETTER_OR_NUMBER = /[\p{L}\p{N}]/u;

/** Text with tidy edges and one spelling for each accented letter. */
const tidyText = z
  .string(code("textRequired"))
  // Browsers send line breaks as two characters.
  .transform((value) => value.replace(/\r\n?/g, "\n").normalize("NFC").trim());

/** Counts whole characters, so an emoji or a rare letter isn't counted twice. */
const fits = (max: number) => (value: string) => [...value].length <= max;

const line = (max: number) =>
  tidyText.pipe(
    z
      .string()
      .refine(fits(max), code("textTooLong"))
      .refine(
        (value) =>
          !CONTROL_CHARACTERS.test(value) &&
          !TEXT_DIRECTION_OVERRIDES.test(value) &&
          (value === "" || LETTER_OR_NUMBER.test(value)),
        code("textInvalid"),
      ),
  );

const requiredLine = (max: number) =>
  line(max).pipe(z.string().min(1, code("textRequired")));

const optionalLine = (max: number) =>
  line(max)
    .transform((value) => value || null)
    .prefault("");

const requiredParagraphs = tidyText.pipe(
  z
    .string()
    .min(1, code("textRequired"))
    .refine(fits(LIMITS.longText), code("textTooLong"))
    .refine(
      (value) =>
        !CONTROL_CHARACTERS.test(value.replace(/[\n\t]/g, "")) &&
        !TEXT_DIRECTION_OVERRIDES.test(value),
      code("textInvalid"),
    ),
);

/**
 * Turns away coordinates, house numbers with postcodes, and long numbers. One
 * short number is fine, because some cities have one. This can't recognise
 * every address, so the form also asks for the city or region only.
 */
const city = requiredLine(LIMITS.city).refine((value) => {
  const numbers = value.match(/\p{Nd}+/gu) ?? [];
  return numbers.length <= 1 && numbers.every((n) => [...n].length <= 2);
}, code("cityInvalid"));

const choice = <const T extends readonly string[]>(options: T) =>
  z.enum(options, code("choiceRequired"));

/** An empty answer, which is what "no answer" options send, becomes null. */
const optionalChoice = <const T extends readonly string[]>(options: T) =>
  z
    .union([z.literal(""), z.enum(options)], code("invalid"))
    .transform((value) => (value === "" ? null : value))
    .prefault("");

const choices = <const T extends readonly string[]>(options: T, max?: number) =>
  z
    .array(z.enum(options, code("invalid")), code("invalid"))
    .transform((values) => [...new Set(values)])
    .refine(
      (values) => max === undefined || values.length <= max,
      code("tooManyChoices"),
    )
    .prefault([]);

const atLeastOne = (values: unknown[]) => values.length > 0;

const isYes = (value: "YES" | "NO") => value === "YES";

export const basicsSchema = z.object({
  displayName: requiredLine(LIMITS.displayName),
  gender: choice(OPTIONS.gender),
  country: choice(COUNTRY_CODES),
  city,
  languages: choices(LANGUAGE_CODES, LIMITS.languages).refine(
    atLeastOne,
    code("choiceRequired"),
  ),
});

export const seekingSchema = z.object({
  genders: choices(OPTIONS.gender).refine(atLeastOne, code("choiceRequired")),
});

export const faithSchema = z
  .object({
    faith: optionalChoice(OPTIONS.faith),
    faithOther: optionalLine(LIMITS.faithOther),
    importance: optionalChoice(OPTIONS.faithImportance),
    acceptedFaiths: choices(OPTIONS.faith),
  })
  .superRefine(({ faith, faithOther }, ctx) => {
    if (faith === "OTHER" && !faithOther) {
      ctx.addIssue({
        code: "custom",
        path: ["faithOther"],
        message: code("textRequired").error,
      });
    }
  })
  // Text left over from an earlier choice of "Other" must not be kept.
  .transform((answers) => ({
    ...answers,
    faithOther: answers.faith === "OTHER" ? answers.faithOther : null,
  }));

export const familySchema = z.object({
  relationshipHistory: choice(OPTIONS.relationshipHistory),
  hasChildren: choice(OPTIONS.yesNo).transform(isYes),
  wantsChildren: choice(OPTIONS.wantsChildren),
  willingToRelocate: choice(OPTIONS.willingToRelocate),
});

export const aboutSchema = z.object({
  aboutMe: requiredParagraphs,
  lookingFor: requiredParagraphs,
  education: optionalChoice(OPTIONS.education),
  occupation: optionalLine(LIMITS.occupation),
});

// `abort` keeps the range from also being checked when one age is wrong, which
// would show a second, misleading error.
const age = z
  .string(code("ageInvalid"))
  .trim()
  .regex(/^\d{1,3}$/, { ...code("ageInvalid"), abort: true })
  .transform(Number)
  .refine((value) => value >= MINIMUM_AGE && value <= LIMITS.oldestAge, {
    ...code("ageInvalid"),
    abort: true,
  });

export const preferencesSchema = z
  .object({
    ageMin: age,
    ageMax: age,
    searchArea: choice(OPTIONS.searchArea),
  })
  .refine(({ ageMin, ageMax }) => ageMin <= ageMax, {
    path: ["ageMax"],
    ...code("ageRangeInvalid"),
  });

/** Deal-breakers are the answers someone accepts. None means it isn't one. */
export const dealBreakersSchema = z.object({
  acceptedCountries: choices(COUNTRY_CODES, LIMITS.acceptedPlacesOrLanguages),
  acceptedLanguages: choices(LANGUAGE_CODES, LIMITS.acceptedPlacesOrLanguages),
  acceptedRelationshipHistories: choices(OPTIONS.relationshipHistory),
  acceptedHasChildren: optionalChoice(OPTIONS.yesNo).transform(
    (value) => value && isYes(value),
  ),
  acceptedWantsChildren: choices(OPTIONS.wantsChildren),
  acceptedWillingToRelocate: choices(OPTIONS.willingToRelocate),
});

export type SeekingAnswers = z.infer<typeof seekingSchema>;
export type FaithAnswers = z.infer<typeof faithSchema>;
export type PlainAnswers =
  | z.infer<typeof basicsSchema>
  | z.infer<typeof familySchema>
  | z.infer<typeof aboutSchema>
  | z.infer<typeof preferencesSchema>
  | z.infer<typeof dealBreakersSchema>;

export const sectionSchema = z.enum(SECTIONS);
export const consentSectionSchema = z.enum(CONSENT_SECTIONS);

/** The first problem with each field. */
export function toProfileFieldErrors(error: z.ZodError): ProfileFieldErrors {
  return firstFieldErrors(error, PROFILE_FIELD_ERRORS, "invalid");
}
