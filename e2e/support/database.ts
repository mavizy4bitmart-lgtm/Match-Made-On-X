import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  type Faith,
  type Gender,
  type Prisma,
  PrismaClient,
} from "../../src/generated/prisma/client";
import { DATABASE_URL } from "./settings";

async function withDb<T>(work: (db: PrismaClient) => Promise<T>): Promise<T> {
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: DATABASE_URL }),
  });
  try {
    return await work(db);
  } finally {
    await db.$disconnect();
  }
}

export function findUser(email: string) {
  return withDb((db) =>
    db.user.findUnique({
      where: { email },
      include: { sessions: true, accounts: true },
    }),
  );
}

export function findProfile(email: string) {
  return withDb((db) =>
    db.profile.findFirst({
      where: { user: { email } },
      include: { seeking: true, faith: true },
    }),
  );
}

interface ProfileChanges extends Partial<Prisma.ProfileUncheckedCreateInput> {
  genders?: Gender[];
  /** A faith, and whether they agreed to show it. */
  believes?: { faith: Faith; shown: boolean };
}

/** Saves every required answer directly, for tests about what happens afterwards. */
export function addCompleteProfile(
  email: string,
  displayName: string,
  { genders = ["MAN"], believes, ...changes }: ProfileChanges = {},
): Promise<void> {
  return withDb(async (db) => {
    const { id } = await db.user.findUniqueOrThrow({ where: { email } });
    await db.profile.create({
      data: {
        userId: id,
        displayName,
        gender: "WOMAN",
        country: "NG",
        city: "Lagos",
        languages: ["en"],
        relationshipHistory: "NEVER_MARRIED",
        hasChildren: false,
        wantsChildren: "OPEN",
        willingToRelocate: "MAYBE",
        aboutMe: "Hello",
        lookingFor: "Someone kind",
        ageMin: 18,
        ageMax: 99,
        searchArea: "ANYWHERE",
        ...changes,
        seeking: {
          create: {
            genders,
            consentedAt: new Date(),
            // Must match CONSENT_VERSIONS, or the form would ask for consent again.
            consentVersion: "2026-12-16",
          },
        },
        faith: believes && {
          create: {
            faith: believes.faith,
            consentedAt: new Date(),
            consentVersion: "2026-12-16",
            displayConsentedAt: believes.shown ? new Date() : null,
            displayConsentVersion: believes.shown ? "2026-12-16" : null,
          },
        },
      },
    });
  });
}

/** Adds a confirmed person who never needs to log in. Returns their user ID. */
export function addUser(email: string, dateOfBirth: Date): Promise<string> {
  return withDb(async (db) => {
    const { id } = await db.user.create({
      data: {
        id: randomUUID(),
        email,
        emailVerified: true,
        name: "",
        dateOfBirth,
        termsAcceptedAt: new Date(),
        locale: "en",
      },
    });
    return id;
  });
}

export function setDateOfBirth(email: string, dateOfBirth: Date) {
  return withDb((db) =>
    db.user.update({ where: { email }, data: { dateOfBirth } }),
  );
}

/** Everyone this person has been suggested, in no particular order. */
export function findSuggestions(email: string) {
  return withDb((db) => db.suggestion.findMany({ where: { user: { email } } }));
}

/** Matches two people directly, with any messages already sent. Returns the match's ID. */
export function addMatch(
  emails: [string, string],
  messages: { from: string; body: string }[] = [],
): Promise<string> {
  return withDb(async (db) => {
    const people = await db.user.findMany({
      where: { email: { in: emails } },
      select: { id: true, email: true },
    });
    const [firstUserId, secondUserId] = people.map(({ id }) => id).sort();
    const idOf = new Map(people.map(({ id, email }) => [email, id]));
    const { id } = await db.match.create({
      data: {
        firstUserId,
        secondUserId,
        messageCount: messages.length,
        messages: {
          create: messages.map(({ from, body }, i) => ({
            number: i + 1,
            senderId: idOf.get(from)!,
            body,
          })),
        },
      },
    });
    return id;
  });
}

/** Every match this person has ever had, with its messages in order. */
export function findMatches(email: string) {
  return withDb((db) =>
    db.match.findMany({
      where: { OR: [{ firstUser: { email } }, { secondUser: { email } }] },
      include: { messages: { orderBy: { number: "asc" } } },
    }),
  );
}

export function findMessages(matchId: string) {
  return withDb((db) => db.message.findMany({ where: { matchId } }));
}

/** Stands in for waiting until tomorrow. */
export function moveSuggestionsToYesterday(email: string) {
  return withDb((db) =>
    db.suggestion.updateMany({
      where: { user: { email } },
      data: { suggestedOn: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    }),
  );
}

/** Saves readiness answers directly. They pass unless `changes` says otherwise. */
export function addReadiness(
  email: string,
  changes: Partial<Prisma.ReadinessUncheckedCreateInput> = {},
): Promise<void> {
  return withDb(async (db) => {
    const { id } = await db.user.findUniqueOrThrow({ where: { email } });
    await db.readiness.create({
      data: {
        currentStatus: "SINGLE",
        relationshipGoal: "MARRIAGE",
        marriageTimeline: "ONE_TO_TWO_YEARS",
        readyForExclusivity: true,
        familyInvolvement: "SOMEWHAT",
        premaritalCounseling: "MAYBE",
        acceptsStandards: true,
        answeredAt: new Date(),
        ...changes,
        userId: id,
      },
    });
  });
}

export function findReadiness(email: string) {
  return withDb((db) => db.readiness.findFirst({ where: { user: { email } } }));
}

/** Stands in for waiting 30 days or 12 months. */
export function moveReadinessTo(
  email: string,
  answeredAt: Date,
): Promise<void> {
  return withDb(async (db) => {
    const { id } = await db.user.findUniqueOrThrow({ where: { email } });
    await db.readiness.update({ where: { userId: id }, data: { answeredAt } });
  });
}

/** How many rows still mention this user, in every table that can. */
export function countUserData(userId: string): Promise<number> {
  return withDb(async (db) => {
    const where = { userId };
    const counts = await Promise.all([
      db.user.count({ where: { id: userId } }),
      db.session.count({ where }),
      db.account.count({ where }),
      db.profile.count({ where }),
      db.profileSeeking.count({ where }),
      db.profileFaith.count({ where }),
      db.readiness.count({ where }),
      db.suggestion.count({
        where: { OR: [where, { candidateId: userId }] },
      }),
      db.match.count({
        where: { OR: [{ firstUserId: userId }, { secondUserId: userId }] },
      }),
      db.message.count({ where: { senderId: userId } }),
      db.verification.count({ where: { value: { contains: userId } } }),
    ]);
    return counts.reduce((sum, count) => sum + count, 0);
  });
}

/** Stands in for waiting 1 or 24 hours. Returns how long the links had left, in minutes. */
export function expireLinks(email: string): Promise<number[]> {
  return withDb(async (db) => {
    const { id } = await db.user.findUniqueOrThrow({ where: { email } });
    const where = { value: { in: [id, `verify-email:${id}`] } };
    const links = await db.verification.findMany({ where });
    await db.verification.updateMany({
      where,
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    return links.map((link) =>
      Math.round((link.expiresAt.getTime() - Date.now()) / 60_000),
    );
  });
}
