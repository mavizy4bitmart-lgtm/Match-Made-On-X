import { CONSENT_VERSIONS } from "./consent";
import type { Section } from "./options";
import type { OwnProfile } from "./profile";

/** Answers the way a form sends them: text and codes, with lists for multiple choices. */
export type FormValues = Partial<Record<string, string | string[]>>;

const MULTIPLE_CHOICE_FIELDS = new Set([
  "languages",
  "genders",
  "acceptedFaiths",
  "acceptedCountries",
  "acceptedLanguages",
  "acceptedRelationshipHistories",
  "acceptedWantsChildren",
  "acceptedWillingToRelocate",
]);

export function readForm(form: FormData): FormValues {
  const values: FormValues = {};
  for (const name of new Set(form.keys())) {
    // React adds fields of its own, which aren't answers.
    if (name.startsWith("$ACTION")) continue;
    const texts = form.getAll(name).filter((v) => typeof v === "string");
    values[name] = MULTIPLE_CHOICE_FIELDS.has(name)
      ? // The picker's list sends an empty value when nothing is chosen in it.
        texts.filter((text) => text !== "")
      : texts[0];
  }
  return values;
}

/** The saved answers of one section, to fill in its form. */
export function toFormValues(
  section: Section,
  profile: OwnProfile | null,
): FormValues {
  if (!profile) return {};
  switch (section) {
    case "basics":
      return {
        displayName: text(profile.displayName),
        gender: text(profile.gender),
        country: text(profile.country),
        city: text(profile.city),
        languages: profile.languages,
      };
    case "seeking":
      return { genders: profile.seeking?.genders };
    case "faith":
      return {
        faith: text(profile.faith?.faith),
        faithOther: text(profile.faith?.faithOther),
        importance: text(profile.faith?.importance),
        acceptedFaiths: profile.faith?.acceptedFaiths,
        // Asks again if the wording has changed since they agreed.
        displayConsent:
          profile.faith?.displayConsentVersion === CONSENT_VERSIONS.faithDisplay
            ? "on"
            : undefined,
      };
    case "family":
      return {
        relationshipHistory: text(profile.relationshipHistory),
        hasChildren: toYesNo(profile.hasChildren),
        wantsChildren: text(profile.wantsChildren),
        willingToRelocate: text(profile.willingToRelocate),
      };
    case "about":
      return {
        aboutMe: text(profile.aboutMe),
        lookingFor: text(profile.lookingFor),
        education: text(profile.education),
        occupation: text(profile.occupation),
      };
    case "preferences":
      return {
        ageMin: profile.ageMin?.toString(),
        ageMax: profile.ageMax?.toString(),
        searchArea: text(profile.searchArea),
      };
    case "deal-breakers":
      return {
        acceptedCountries: profile.acceptedCountries,
        acceptedLanguages: profile.acceptedLanguages,
        acceptedRelationshipHistories: profile.acceptedRelationshipHistories,
        acceptedHasChildren: toYesNo(profile.acceptedHasChildren),
        acceptedWantsChildren: profile.acceptedWantsChildren,
        acceptedWillingToRelocate: profile.acceptedWillingToRelocate,
      };
  }
}

const text = (value: string | null | undefined) => value ?? undefined;

function toYesNo(value: boolean | null): "YES" | "NO" | undefined {
  if (value === null) return undefined;
  return value ? "YES" : "NO";
}
