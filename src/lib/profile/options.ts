// The codes people can choose from. Their text is under `Profile.options` in the
// messages files. Safe to import in the browser: it doesn't load the database client.
import {
  Education,
  Faith,
  FaithImportance,
  Gender,
  RelationshipHistory,
  SearchArea,
  WantsChildren,
  WillingToRelocate,
} from "@/generated/prisma/enums";

export const OPTIONS = {
  gender: Object.values(Gender),
  relationshipHistory: Object.values(RelationshipHistory),
  yesNo: ["YES", "NO"],
  wantsChildren: Object.values(WantsChildren),
  willingToRelocate: Object.values(WillingToRelocate),
  education: Object.values(Education),
  faith: Object.values(Faith),
  faithImportance: Object.values(FaithImportance),
  searchArea: Object.values(SearchArea),
} as const;

/** In the order people fill them in. Each is also the last part of its page's address. */
export const SECTIONS = [
  "basics",
  "seeking",
  "faith",
  "family",
  "about",
  "preferences",
  "deal-breakers",
] as const;

export type Section = (typeof SECTIONS)[number];

/** Sections whose answers are stored only with explicit consent. */
export const CONSENT_SECTIONS = ["seeking", "faith"] as const;

export type ConsentSection = (typeof CONSENT_SECTIONS)[number];

export const LIMITS = {
  displayName: 50,
  city: 60,
  occupation: 80,
  faithOther: 60,
  longText: 1000,
  languages: 10,
  acceptedPlacesOrLanguages: 20,
  oldestAge: 120,
} as const;

export interface Option {
  value: string;
  label: string;
}
