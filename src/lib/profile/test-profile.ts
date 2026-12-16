import type { OwnProfile } from "./profile";

/** For unit tests: a profile with only the required answers. */
export const completeProfile: OwnProfile = {
  userId: "user-1",
  createdAt: new Date(0),
  updatedAt: new Date(0),
  displayName: "Amara",
  gender: "WOMAN",
  country: "NG",
  city: "Lagos",
  languages: ["en"],
  relationshipHistory: "NEVER_MARRIED",
  hasChildren: false,
  wantsChildren: "OPEN",
  willingToRelocate: "MAYBE",
  education: null,
  occupation: null,
  aboutMe: "Hello",
  lookingFor: "Someone kind",
  acceptedCountries: [],
  acceptedLanguages: [],
  acceptedRelationshipHistories: [],
  acceptedHasChildren: null,
  acceptedWantsChildren: [],
  acceptedWillingToRelocate: [],
  seeking: {
    userId: "user-1",
    genders: ["MAN"],
    consentedAt: new Date(0),
    consentVersion: "1",
  },
  faith: null,
};
