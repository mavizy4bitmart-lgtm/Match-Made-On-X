import { PrismaPg } from "@prisma/adapter-pg";
import { type Prisma, PrismaClient } from "../../src/generated/prisma/client";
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

/** Saves every required answer directly, for tests about what happens afterwards. */
export function addCompleteProfile(
  email: string,
  displayName: string,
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
        seeking: {
          create: {
            genders: ["MAN"],
            consentedAt: new Date(),
            // Must match CONSENT_VERSIONS, or the form would ask for consent again.
            consentVersion: "2026-12-16",
          },
        },
      },
    });
  });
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
