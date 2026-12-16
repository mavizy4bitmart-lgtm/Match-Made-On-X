import type { Prisma } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { accountSelect, toMatchPerson } from "@/lib/matching/person";

/**
 * The one rule for who may use a conversation: the two people in it, until
 * either of them unmatches. Every query that reads or changes a match or its
 * messages must include it.
 */
export const activeMatchOf = (userId: string) =>
  ({
    closedAt: null,
    OR: [{ firstUserId: userId }, { secondUserId: userId }],
  }) satisfies Prisma.MatchWhereInput;

/**
 * The logged-in person's ID, or null if they may not use matching now. It checks
 * the same things as `requireReadiness`, for route handlers, which can't redirect.
 */
export async function findMessagingUser(): Promise<string | null> {
  const session = await getSession();
  if (!session?.user.emailVerified) return null;
  const account = await getDb().user.findUnique({
    where: { id: session.user.id },
    select: accountSelect,
  });
  return account && toMatchPerson(account) ? account.id : null;
}
