import { type MatchPerson, shownFaith } from "./person";
import { regionOf } from "./regions";

/** Whether `other` is acceptable to `me`. Each rule also runs the other way round. */
type Filter = (me: MatchPerson, other: MatchPerson) => boolean;

/** An empty list means the field isn't a deal-breaker. */
const accepts = <T>(accepted: T[], answer: T) =>
  accepted.length === 0 || accepted.includes(answer);

/**
 * Yes-or-no rules that decide who can be suggested to whom. They must stay apart
 * from the score in score.ts. Being in matching at all is checked before these,
 * by `toMatchPerson`.
 */
export const FILTERS = {
  notMyself: (me, other) => me.id !== other.id,

  gender: (me, other) =>
    me.profile.seeking.genders.includes(other.profile.gender),

  age: (me, other) =>
    me.profile.ageMin <= other.age && other.age <= me.profile.ageMax,

  // Where people live now. Being willing to move doesn't count as living there.
  searchArea: ({ profile: me }, { profile: other }) => {
    switch (me.searchArea) {
      case "MY_COUNTRY":
        return me.country === other.country;
      case "MY_REGION":
        return regionOf(me.country) === regionOf(other.country);
      case "ANYWHERE":
        return true;
    }
  },

  relocation: ({ profile: me }, { profile: other }) =>
    me.country === other.country ||
    me.willingToRelocate !== "NO" ||
    other.willingToRelocate !== "NO",

  // Deal-breakers, from here on.

  countries: (me, other) =>
    accepts(me.profile.acceptedCountries, other.profile.country),

  languages: ({ profile: { acceptedLanguages } }, other) =>
    acceptedLanguages.length === 0 ||
    acceptedLanguages.some((l) => other.profile.languages.includes(l)),

  relationshipHistory: (me, other) =>
    accepts(
      me.profile.acceptedRelationshipHistories,
      other.profile.relationshipHistory,
    ),

  hasChildren: ({ profile: { acceptedHasChildren } }, other) =>
    acceptedHasChildren === null ||
    acceptedHasChildren === other.profile.hasChildren,

  wantsChildren: (me, other) =>
    accepts(me.profile.acceptedWantsChildren, other.profile.wantsChildren),

  willingToRelocate: (me, other) =>
    accepts(
      me.profile.acceptedWillingToRelocate,
      other.profile.willingToRelocate,
    ),

  // Only a faith the other person shows can satisfy this. If a hidden one did,
  // being suggested would reveal it.
  faith: (me, other) => {
    const accepted = me.profile.faith?.acceptedFaiths ?? [];
    const shown = shownFaith(other.profile);
    return accepted.length === 0 || (!!shown && accepted.includes(shown.faith));
  },
} satisfies Record<string, Filter>;

/** Whether both people pass every filter for each other. */
export function areCompatible(a: MatchPerson, b: MatchPerson): boolean {
  return Object.values(FILTERS).every((passes) => passes(a, b) && passes(b, a));
}
