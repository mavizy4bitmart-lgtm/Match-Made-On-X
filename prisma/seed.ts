// Adds demo people to the local database: `npm run seed`. Running it again
// refreshes the same people and their conversations, and changes nobody else.
// `npm run demo:reset` empties the database first.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { hashPassword } from "better-auth/crypto";
import { getDb } from "@/lib/db";
import { parseSeedEnv } from "@/lib/env";
import { pairOf } from "@/lib/matching/matches";
import { saveFaith, saveSeeking } from "@/lib/profile/consent";
import { DEMO_MATCHES } from "./demo-conversations";
import { DEMO_LOGIN, DEMO_PEOPLE, type DemoPerson } from "./demo-profiles";

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

type DemoMatch = (typeof DEMO_MATCHES)[number];

if (existsSync(".env")) process.loadEnvFile(".env");

async function seed(): Promise<void> {
  // Before anything is deleted or added.
  const { SEED_DEMO_PASSWORD } = parseSeedEnv(process.env);

  if (process.argv.includes("--reset")) {
    execSync("npx prisma migrate reset --force", { stdio: "inherit" });
  }
  try {
    for (const person of DEMO_PEOPLE) await savePerson(person);
    await savePassword(SEED_DEMO_PASSWORD);
    for (const match of DEMO_MATCHES) await saveMatch(match);
  } finally {
    await getDb().$disconnect();
  }
  console.log(
    `Saved ${DEMO_PEOPLE.length} demo people. Log in as ${DEMO_LOGIN.email} with SEED_DEMO_PASSWORD from .env.`,
  );
}

async function savePerson({
  id,
  email,
  age,
  plain,
  seeking,
  faith,
  showsFaith,
  readiness,
}: DemoPerson): Promise<void> {
  const db = getDb();
  const now = new Date();
  // Half a year past their birthday, so the age stays right for months.
  const dateOfBirth = new Date(now.getTime() - 182 * DAY_MS);
  dateOfBirth.setUTCFullYear(dateOfBirth.getUTCFullYear() - age);

  const user = {
    email,
    emailVerified: true,
    name: "",
    dateOfBirth,
    termsAcceptedAt: now,
    locale: "en",
  };
  await db.user.upsert({
    where: { id },
    create: { id, ...user },
    update: user,
  });
  await db.profile.upsert({
    where: { userId: id },
    create: { userId: id, ...plain },
    update: plain,
  });
  if (seeking) await saveSeeking(id, seeking, true);
  if (faith) {
    await saveFaith(id, faith, { toStore: true, toDisplay: showsFaith });
  }

  if (readiness) {
    const { daysAgo, ...answers } = readiness;
    const row = {
      ...answers,
      answeredAt: new Date(now.getTime() - daysAgo * DAY_MS),
    };
    await db.readiness.upsert({
      where: { userId: id },
      create: { userId: id, ...row },
      update: row,
    });
  }
}

/** Saved the way Better Auth saves it at sign-up, so the normal login works. */
async function savePassword(plainText: string): Promise<void> {
  const { id } = DEMO_LOGIN;
  const password = await hashPassword(plainText);
  await getDb().account.upsert({
    where: { id },
    create: {
      id,
      accountId: id,
      providerId: "credential",
      userId: id,
      password,
    },
    update: { password },
  });
}

/** Puts a demo match and its messages back as they started. */
async function saveMatch({
  loginId,
  otherId,
  daysAgo,
  messages,
  unread,
}: DemoMatch): Promise<void> {
  const matchedAt = new Date(Date.now() - daysAgo * DAY_MS);
  const pair = pairOf(loginId, otherId);
  const loginHasSeen = messages.length - unread;
  const loginIsFirst = pair.firstUserId === loginId;

  await getDb().$transaction(async (db) => {
    for (const [userId, candidateId] of [
      [loginId, otherId],
      [otherId, loginId],
    ]) {
      const like = {
        // A date without a time. Before today, so it leaves today's suggestions free.
        suggestedOn: matchedAt,
        decision: "LIKED" as const,
        decidedAt: matchedAt,
      };
      await db.suggestion.upsert({
        where: { userId_candidateId: { userId, candidateId } },
        create: { userId, candidateId, ...like },
        update: like,
      });
    }

    await db.match.deleteMany({ where: pair });
    await db.match.create({
      data: {
        ...pair,
        createdAt: matchedAt,
        messageCount: messages.length,
        firstReadUpTo: loginIsFirst ? loginHasSeen : messages.length,
        secondReadUpTo: loginIsFirst ? messages.length : loginHasSeen,
        messages: {
          create: messages.map(({ from, body }, i) => ({
            number: i + 1,
            senderId: from === "login" ? loginId : otherId,
            body,
            sentAt: new Date(matchedAt.getTime() + (i + 1) * 9 * MINUTE_MS),
          })),
        },
      },
    });
  });
}

seed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
