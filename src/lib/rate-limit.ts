import { createHmac } from "node:crypto";
import { getDb } from "@/lib/db";
import { parseEnv } from "@/lib/env";

const MINUTE = 60;
const HOUR = 60 * MINUTE;

interface Limit {
  max: number;
  windowSeconds: number;
}

/** `account` counts per email address, whether or not that email is registered. */
const LIMITS = {
  signUp: {
    account: { max: 3, windowSeconds: HOUR },
    ip: { max: 10, windowSeconds: HOUR },
  },
  logIn: {
    account: { max: 10, windowSeconds: 15 * MINUTE },
    ip: { max: 50, windowSeconds: 15 * MINUTE },
  },
  resendVerification: {
    account: { max: 3, windowSeconds: HOUR },
    ip: { max: 10, windowSeconds: HOUR },
  },
  requestReset: {
    account: { max: 3, windowSeconds: HOUR },
    ip: { max: 10, windowSeconds: HOUR },
  },
  deleteAccount: {
    account: { max: 10, windowSeconds: 15 * MINUTE },
    ip: { max: 50, windowSeconds: 15 * MINUTE },
  },
  sendMessage: {
    account: { max: 20, windowSeconds: MINUTE },
    ip: { max: 100, windowSeconds: MINUTE },
  },
  resetPassword: {
    ip: { max: 10, windowSeconds: HOUR },
  },
} satisfies Record<string, { account?: Limit; ip: Limit }>;

type LimitedAction = keyof typeof LIMITS;

/** Counts this attempt and says whether it may go ahead. */
export async function isAllowed(
  action: LimitedAction,
  subject: { ip: string; email?: string },
): Promise<boolean> {
  const limits: { account?: Limit; ip: Limit } = LIMITS[action];

  // IP first, so a blocked visitor can't go on using up someone else's account limit.
  if (!(await countAttempt(`${action}:ip:${subject.ip}`, limits.ip))) {
    return false;
  }
  if (!limits.account) {
    return true;
  }
  if (!subject.email) {
    throw new Error(`The ${action} limit needs an email`);
  }
  return countAttempt(`${action}:account:${subject.email}`, limits.account);
}

async function countAttempt(name: string, limit: Limit): Promise<boolean> {
  const db = getDb();
  const key = hashKey(name);

  // One statement, so simultaneous attempts can't all read the same old count.
  const [row] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "rate_limit" AS current ("key", "count", "expiresAt")
    VALUES (${key}, 1, now() + make_interval(secs => ${limit.windowSeconds}::double precision))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN current."expiresAt" <= now() THEN 1 ELSE current."count" + 1 END,
      "expiresAt" = CASE WHEN current."expiresAt" <= now() THEN excluded."expiresAt" ELSE current."expiresAt" END
    RETURNING "count"
  `;

  if (row.count === 1) {
    await db.$executeRaw`DELETE FROM "rate_limit" WHERE "expiresAt" <= now()`;
  }
  return row.count <= limit.max;
}

/** Keyed, because a plain hash of an email or IP can be reversed by guessing. */
function hashKey(name: string): string {
  const { BETTER_AUTH_SECRET } = parseEnv(process.env);
  return createHmac("sha256", BETTER_AUTH_SECRET)
    .update(`rate-limit:${name}`)
    .digest("hex");
}
