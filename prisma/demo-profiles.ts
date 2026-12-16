// Invented people for local development. Nobody here is real: every name starts
// with "Demo" and every "About me" says so. Keep it that way.
import type {
  Faith,
  Gender,
  RelationshipHistory,
  WantsChildren,
  WillingToRelocate,
} from "@/generated/prisma/enums";
import {
  FaithImportance,
  FamilyInvolvement,
  MarriageTimeline,
  SearchArea,
} from "@/generated/prisma/enums";
import { MINIMUM_AGE } from "@/lib/auth/age";
import type {
  FaithAnswers,
  PlainAnswers,
  SeekingAnswers,
} from "@/lib/profile/validation";
import type { ReadinessAnswers } from "@/lib/readiness/validation";

type AllAnswers<T> = T extends unknown ? (answers: T) => void : never;
/** Every answer that needs no separate consent, from all the sections together. */
type Plain =
  AllAnswers<PlainAnswers> extends (answers: infer All) => void ? All : never;

export interface DemoPerson {
  id: string;
  email: string;
  age: number;
  plain: Partial<Plain>;
  /** Null: they haven't reached this part of the profile. */
  seeking: SeekingAnswers | null;
  faith: FaithAnswers | null;
  showsFaith: boolean;
  /** Null: they haven't answered the questionnaire. */
  readiness: (ReadinessAnswers & { daysAgo: number }) | null;
}

type Row = [
  name: string,
  gender: Gender,
  age: number,
  country: string,
  city: string,
  languages: string,
  faith: Faith | null, // null: they haven't shared it
];

const ROWS: Row[] = [
  ["Amara", "WOMAN", 29, "NG", "Lagos", "en ig", "CHRISTIAN"],
  ["Tunde", "MAN", 33, "NG", "Ibadan", "en yo", "MUSLIM"],
  ["Zainab", "WOMAN", 26, "NG", "Kano", "ha en", "MUSLIM"],
  ["Emeka", "MAN", 38, "NG", "Enugu", "en ig", "CHRISTIAN"],
  ["Ifá", "WOMAN", 41, "NG", "Osogbo", "yo en", "TRADITIONAL"],
  ["Kwame", "MAN", 31, "GH", "Accra", "en ak", "CHRISTIAN"],
  ["Efua", "WOMAN", 35, "GH", "Kumasi", "ak en", null],
  ["Wanjiru", "WOMAN", 28, "KE", "Nairobi", "sw en", "CHRISTIAN"],
  ["Otieno", "MAN", 44, "KE", "Kisumu", "sw en", "BAHAI"],
  ["Selam", "WOMAN", 32, "ET", "Addis Ababa", "am en", "CHRISTIAN"],
  ["Thabo", "MAN", 36, "ZA", "Durban", "zu en", "AGNOSTIC"],
  ["Lerato", "WOMAN", 24, "ZA", "Cape Town", "st en", "SPIRITUAL"],
  ["Youssef", "MAN", 34, "EG", "Cairo", "ar en", "MUSLIM"],
  ["ليلى", "WOMAN", 30, "EG", "الإسكندرية", "ar fr", "MUSLIM"],
  ["Hanane", "WOMAN", 37, "MA", "Rabat", "ar fr", "NOT_RELIGIOUS"],
  ["Priya", "WOMAN", 27, "IN", "Pune", "hi en mr", "HINDU"],
  ["Arjun", "MAN", 30, "IN", "Bengaluru", "kn en hi", "HINDU"],
  ["Harleen", "WOMAN", 31, "IN", "Amritsar", "pa hi en", "SIKH"],
  ["Gurpreet", "MAN", 35, "IN", "Ludhiana", "pa en", "SIKH"],
  ["Mehul", "MAN", 40, "IN", "Ahmedabad", "gu hi en", "JAIN"],
  ["Riddhi", "WOMAN", 33, "IN", "Surat", "gu en", "JAIN"],
  ["Farhad", "MAN", 46, "IN", "Mumbai", "gu en", "ZOROASTRIAN"],
  ["Ayesha", "WOMAN", 29, "PK", "Lahore", "ur en", "MUSLIM"],
  ["Nimal", "MAN", 42, "LK", "Kandy", "si en", "BUDDHIST"],
  ["Sunita", "WOMAN", 25, "NP", "Pokhara", "ne en", "HINDU"],
  ["さくら", "WOMAN", 34, "JP", "京都", "ja en", "SHINTO"],
  ["Haruto", "MAN", 37, "JP", "Osaka", "ja", "BUDDHIST"],
  ["Mei", "WOMAN", 32, "TW", "Tainan", "zh en", "TAOIST"],
  ["Wei", "MAN", 36, "SG", "Singapore", "zh en", "TAOIST"],
  ["Ji-woo", "WOMAN", 30, "KR", "Busan", "ko en", "NOT_RELIGIOUS"],
  ["Somchai", "MAN", 45, "TH", "Chiang Mai", "th en", "BUDDHIST"],
  ["Linh", "WOMAN", 28, "VN", "Da Nang", "vi en", null],
  ["Putri", "WOMAN", 27, "ID", "Bandung", "id en", "MUSLIM"],
  ["Jose", "MAN", 39, "PH", "Cebu", "fil en", "CHRISTIAN"],
  ["Noa", "WOMAN", 31, "IL", "Haifa", "he en", "JEWISH"],
  ["Eitan", "MAN", 33, "IL", "Tel Aviv", "he en", "ATHEIST"],
  ["Elif", "WOMAN", 36, "TR", "Izmir", "tr en", "AGNOSTIC"],
  ["Aigerim", "WOMAN", 29, "KZ", "Almaty", "kk ru", "MUSLIM"],
  ["Claire", "WOMAN", 43, "FR", "Lyon", "fr en", "ATHEIST"],
  ["Mathieu", "MAN", 47, "FR", "Nantes", "fr", "NOT_RELIGIOUS"],
  ["Lena", "WOMAN", 38, "DE", "Leipzig", "de en", "NOT_RELIGIOUS"],
  ["Jonas", "MAN", 41, "DE", "Bremen", "de en", "CHRISTIAN"],
  ["Sofía", "WOMAN", 35, "ES", "Seville", "es en", "CHRISTIAN"],
  ["Marek", "MAN", 52, "PL", "Gdańsk", "pl en", "CHRISTIAN"],
  ["Freya", "WOMAN", 34, "IS", "Reykjavik", "is en", "PAGAN"],
  ["Rowan", "NON_BINARY", 32, "GB", "Bristol", "en cy", "PAGAN"],
  ["David", "MAN", 58, "GB", "Leeds", "en", "JEWISH"],
  ["Margaret", "WOMAN", 61, "GB", "Glasgow", "en", "CHRISTIAN"],
  ["Nur", "WOMAN", 30, "GB", "Birmingham", "en bn", "MUSLIM"],
  ["Maya", "WOMAN", 37, "US", "Atlanta", "en", "SPIRITUAL"],
  ["Marcus", "MAN", 40, "US", "Chicago", "en", "CHRISTIAN"],
  ["Alex", "NON_BINARY", 28, "US", "Portland", "en es", "AGNOSTIC"],
  ["Ruth", "WOMAN", 68, "US", "Boston", "en he", "JEWISH"],
  ["Walter", "MAN", 75, "US", "Phoenix", "en", null],
  ["Noor", "NON_BINARY", 35, "CA", "Toronto", "en ur", "BAHAI"],
  ["Camila", "WOMAN", 33, "BR", "Recife", "pt", "OTHER"],
  ["Rafael", "MAN", 36, "BR", "Curitiba", "pt en", "SPIRITUAL"],
  ["Diego", "MAN", 20, "MX", "Puebla", "es en", "CHRISTIAN"],
  ["Valentina", "WOMAN", 22, "CO", "Medellín", "es en", null],
  ["Tāne", "MAN", 49, "NZ", "Wellington", "en mi", "TRADITIONAL"],
];

const WORDS_FOR_OTHER = "Candomblé";

/** Spreads the options over people evenly, and the same way every time. */
const pick = <T>(options: readonly T[], n: number): T =>
  options[n % options.length];

// example.test can never belong to anyone, so no email can reach a real person.
const emailOf = (id: string) => `${id}@example.test`;

const aboutText = (hobby: string) =>
  `This is a demo profile, not a real person. I enjoy ${hobby}.`;
const LOOKING_FOR = "Demo text: someone kind who is ready to build a home.";

/** Most people here seek one other gender. Some seek their own, or several. */
function seekingFor(gender: Gender, n: number): Gender[] {
  if (gender === "NON_BINARY") return ["WOMAN", "MAN", "NON_BINARY"];
  if (n % 10 === 8) return [gender];
  const usual: Gender = gender === "WOMAN" ? "MAN" : "WOMAN";
  return n % 10 === 5 ? [usual, "NON_BINARY"] : [usual];
}

const WANTS_CHILDREN: WantsChildren[] = ["YES", "YES", "OPEN", "NO", "YES"];
const RELOCATE: WillingToRelocate[] = ["MAYBE", "YES", "NO"];
const HISTORY: RelationshipHistory[] = [
  "NEVER_MARRIED",
  "NEVER_MARRIED",
  "DIVORCED",
  "NEVER_MARRIED",
  "WIDOWED",
];
const HOBBIES = [
  "long walks and strong tea",
  "cooking for friends",
  "choir practice and old films",
  "gardening and football",
  "quiet mornings with a book",
  "dancing at family weddings",
];

const PASSING = {
  currentStatus: "SINGLE",
  relationshipGoal: "MARRIAGE",
  marriageTimeline: "ONE_TO_TWO_YEARS",
  readyForExclusivity: true,
  familyInvolvement: "SOMEWHAT",
  premaritalCounseling: "MAYBE",
  acceptsStandards: true,
} satisfies ReadinessAnswers;

const demoId = (number: number) => `demo-${String(number).padStart(2, "0")}`;

/** People with a complete profile who passed the readiness questionnaire. */
export const DEMO_PROFILES = ROWS.map(
  ([name, gender, age, country, city, languages, faith], n) => ({
    id: demoId(n + 1),
    email: emailOf(demoId(n + 1)),
    age,
    plain: {
      displayName: `Demo ${name}`,
      gender,
      country,
      city,
      languages: languages.split(" "),
      relationshipHistory: pick(HISTORY, n),
      hasChildren: pick(HISTORY, n) !== "NEVER_MARRIED" && n % 2 === 0,
      wantsChildren: age > 48 ? ("NO" as const) : pick(WANTS_CHILDREN, n),
      willingToRelocate: pick(RELOCATE, n),
      aboutMe: aboutText(pick(HOBBIES, n)),
      lookingFor: LOOKING_FOR,
      ageMin: Math.max(MINIMUM_AGE, age - 9),
      ageMax: age + 10,
      searchArea: pick(
        [SearchArea.ANYWHERE, SearchArea.ANYWHERE, SearchArea.MY_REGION],
        n,
      ),
    },
    seeking: { genders: seekingFor(gender, n) },
    faith: {
      faith,
      faithOther: faith === "OTHER" ? WORDS_FOR_OTHER : null,
      importance: faith && pick(Object.values(FaithImportance), n),
      // A few people accept only their own faith.
      acceptedFaiths: faith && n % 9 === 0 ? [faith] : [],
    },
    /** Every fourth person shares their faith but keeps it hidden. */
    showsFaith: faith !== null && n % 4 !== 3,
    readiness: {
      ...PASSING,
      marriageTimeline: pick(Object.values(MarriageTimeline), n),
      familyInvolvement: pick(Object.values(FamilyInvolvement), n >> 1),
      daysAgo: 0,
    },
  }),
) satisfies DemoPerson[];

/** The only demo person with a password. It comes from SEED_DEMO_PASSWORD. */
export const DEMO_LOGIN = {
  id: "demo-login",
  email: emailOf("demo"),
  age: 34,
  plain: {
    displayName: "Demo Elias",
    gender: "MAN",
    country: "CA",
    city: "Montreal",
    languages: ["en", "fr", "ar"],
    relationshipHistory: "NEVER_MARRIED",
    hasChildren: false,
    wantsChildren: "YES",
    willingToRelocate: "YES",
    education: "BACHELOR",
    occupation: "Carpenter",
    aboutMe: aboutText("woodwork, long dinners, and bad puns"),
    lookingFor: LOOKING_FOR,
    ageMin: 27,
    ageMax: 42,
    searchArea: "ANYWHERE",
    acceptedLanguages: ["en", "fr", "ar"],
  },
  seeking: { genders: ["WOMAN"] },
  faith: {
    faith: "CHRISTIAN",
    faithOther: null,
    importance: "SOMEWHAT",
    acceptedFaiths: [],
  },
  showsFaith: true,
  readiness: { ...PASSING, daysAgo: 7 },
} satisfies DemoPerson;

const outsideMatching = (
  number: number,
  name: string,
  readiness: DemoPerson["readiness"],
): DemoPerson => ({
  id: demoId(number),
  email: emailOf(demoId(number)),
  age: 33,
  plain: {
    displayName: `Demo ${name}`,
    gender: "WOMAN",
    country: "CA",
    city: "Halifax",
    languages: ["en", "fr"],
    relationshipHistory: "NEVER_MARRIED",
    hasChildren: false,
    wantsChildren: "YES",
    willingToRelocate: "YES",
    aboutMe: aboutText("testing who may enter matching"),
    lookingFor: LOOKING_FOR,
    ageMin: 25,
    ageMax: 45,
    searchArea: "ANYWHERE",
  },
  seeking: { genders: ["MAN"] },
  faith: null,
  showsFaith: false,
  readiness,
});

/**
 * One person for each way of being kept out of matching. Only that keeps them
 * from being suggested to the demo login: they fit in every other way.
 */
export const DEMO_OUTSIDE_MATCHING = {
  waiting: outsideMatching(61, "Wren", {
    ...PASSING,
    currentStatus: "SEPARATED",
    daysAgo: 5,
  }),
  mayRetake: outsideMatching(62, "Odile", {
    ...PASSING,
    relationshipGoal: "NOT_SURE",
    readyForExclusivity: false,
    daysAgo: 45,
  }),
  reconfirm: outsideMatching(63, "Juniper", { ...PASSING, daysAgo: 400 }),
  unanswered: outsideMatching(64, "Solveig", null),
  unfinishedProfile: {
    ...outsideMatching(65, "Petra", null),
    plain: {
      displayName: "Demo Petra",
      gender: "WOMAN",
      country: "CA",
      city: "Halifax",
      languages: ["en"],
    },
    seeking: null,
  },
} satisfies Record<string, DemoPerson>;

export const DEMO_PEOPLE: DemoPerson[] = [
  ...DEMO_PROFILES,
  DEMO_LOGIN,
  ...Object.values(DEMO_OUTSIDE_MATCHING),
];
