import { requireVerifiedUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { activeMatchOf } from "@/lib/messaging/access";
import { requireReadiness } from "@/lib/readiness/readiness";
import { type PersonCard, toCard } from "./card";
import { accountSelect } from "./person";

export interface Match {
  /** Also the last part of the conversation's address. */
  id: string;
  card: PersonCard;
}

/**
 * Two people in the order the `match` table keeps them, so that each pair has
 * only one match. A database check compares them the same way.
 */
export function pairOf(a: string, b: string) {
  const [firstUserId, secondUserId] = a < b ? [a, b] : [b, a];
  return { firstUserId, secondUserId };
}

/**
 * The logged-in person's matches, those with the latest activity first. It takes
 * no user ID, so it can't be asked for anyone else's. For Server Components.
 */
export async function getOwnMatches(): Promise<Match[]> {
  await requireReadiness();
  const { id } = await requireVerifiedUser();
  return findMatches(id);
}

/**
 * A match stays until someone unmatches, even if their answers stop fitting.
 * Only `getOwnMatches` and tests should call this: it doesn't check who is asking.
 */
export async function findMatches(userId: string): Promise<Match[]> {
  const rows = await getDb().match.findMany({
    where: activeMatchOf(userId),
    select: {
      id: true,
      createdAt: true,
      firstUserId: true,
      firstUser: { select: accountSelect },
      secondUser: { select: accountSelect },
      messages: {
        orderBy: { number: "desc" },
        take: 1,
        select: { sentAt: true },
      },
    },
  });

  return rows
    .map((row) => ({
      id: row.id,
      card: toCard(row.firstUserId === userId ? row.secondUser : row.firstUser),
      activeAt: (row.messages[0]?.sentAt ?? row.createdAt).getTime(),
    }))
    .sort((a, b) => b.activeAt - a.activeAt || (a.id < b.id ? -1 : 1))
    .flatMap(({ id, card }) => (card ? [{ id, card }] : []));
}
