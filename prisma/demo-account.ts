import type { Account } from "@/lib/matching/person";
import { believes, seeking } from "@/lib/matching/test-people";
import type { DemoPerson } from "./demo-profiles";

const DAY_MS = 24 * 60 * 60 * 1000;

/** For unit tests: a demo person the way matching reads them from the database. */
export function toAccount(
  { id, age, plain, faith, showsFaith, readiness, ...person }: DemoPerson,
  now: Date = new Date(),
): Account {
  const dateOfBirth = new Date(now.getTime() - 182 * DAY_MS);
  dateOfBirth.setUTCFullYear(dateOfBirth.getUTCFullYear() - age);

  return {
    id,
    dateOfBirth,
    profile: {
      userId: id,
      createdAt: now,
      updatedAt: now,
      // What the database holds until each section is saved.
      displayName: null,
      gender: null,
      country: null,
      city: null,
      languages: [],
      relationshipHistory: null,
      hasChildren: null,
      wantsChildren: null,
      willingToRelocate: null,
      education: null,
      occupation: null,
      aboutMe: null,
      lookingFor: null,
      ageMin: null,
      ageMax: null,
      searchArea: null,
      acceptedCountries: [],
      acceptedLanguages: [],
      acceptedRelationshipHistories: [],
      acceptedHasChildren: null,
      acceptedWantsChildren: [],
      acceptedWillingToRelocate: [],
      ...plain,
      seeking: person.seeking && seeking(...person.seeking.genders),
      faith:
        faith &&
        believes(faith.faith, {
          importance: faith.importance,
          accepts: faith.acceptedFaiths,
          hidden: !showsFaith,
        }),
    },
    readiness: readiness && toReadinessRow(id, readiness, now),
  };
}

function toReadinessRow(
  userId: string,
  { daysAgo, ...answers }: NonNullable<DemoPerson["readiness"]>,
  now: Date,
): Account["readiness"] {
  const answeredAt = new Date(now.getTime() - daysAgo * DAY_MS);
  return { ...answers, userId, answeredAt };
}
