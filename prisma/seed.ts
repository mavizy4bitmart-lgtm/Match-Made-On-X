// Adds demo people to the local database: `npm run seed`. Running it again
// refreshes the same people and changes nobody else.
import { existsSync } from "node:fs";
import { getDb } from "@/lib/db";
import { LOCAL_HOSTNAMES, parseEnv } from "@/lib/env";
import { saveFaith, saveSeeking } from "@/lib/profile/consent";
import { DEMO_PROFILES } from "./demo-profiles";

const DAY_MS = 24 * 60 * 60 * 1000;

type DemoProfile = (typeof DEMO_PROFILES)[number];

if (existsSync(".env")) process.loadEnvFile(".env");

async function seed(): Promise<void> {
  // Fake people must never reach a database that real people use.
  const { hostname } = new URL(parseEnv(process.env).DATABASE_URL);
  if (!LOCAL_HOSTNAMES.has(hostname)) {
    throw new Error(
      "Demo profiles can only be added to a database on localhost",
    );
  }
  try {
    for (const demo of DEMO_PROFILES) await save(demo);
  } finally {
    await getDb().$disconnect();
  }
  console.log(`Saved ${DEMO_PROFILES.length} demo profiles.`);
}

async function save({
  id,
  age,
  plain,
  seeking,
  faith,
  showsFaith,
  readiness,
}: DemoProfile): Promise<void> {
  const db = getDb();
  const now = new Date();
  // Half a year past their birthday, so the age stays right for months.
  const dateOfBirth = new Date(now.getTime() - 182 * DAY_MS);
  dateOfBirth.setUTCFullYear(dateOfBirth.getUTCFullYear() - age);

  const user = {
    // Nothing can be sent to .invalid, and without a password nobody can log in.
    email: `${id}@demo.invalid`,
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
  await saveSeeking(id, seeking, true);
  await saveFaith(id, faith, { toStore: true, toDisplay: showsFaith });

  const answers = { ...readiness, answeredAt: now };
  await db.readiness.upsert({
    where: { userId: id },
    create: { userId: id, ...answers },
    update: answers,
  });
}

seed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
