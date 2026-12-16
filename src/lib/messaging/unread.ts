import { getDb } from "@/lib/db";
import { activeMatchOf } from "./access";

/** Unread messages by match. Matches with none are left out. */
export type UnreadCounts = Record<string, number>;

/**
 * How many messages from others this person hasn't seen, by match. The caller must have checked that they are logged in and
 * may enter matching.
 */
export async function countUnread(userId: string): Promise<UnreadCounts> {
  const { match, message } = getDb();
  const matches = await match.findMany({
    where: activeMatchOf(userId),
    select: {
      id: true,
      messageCount: true,
      firstUserId: true,
      firstReadUpTo: true,
      secondReadUpTo: true,
    },
  });
  const unseen = matches.flatMap((row) => {
    const readUpTo =
      row.firstUserId === userId ? row.firstReadUpTo : row.secondReadUpTo;
    return row.messageCount > readUpTo
      ? [{ matchId: row.id, number: { gt: readUpTo } }]
      : [];
  });
  if (unseen.length === 0) return {};

  const counts = await message.groupBy({
    by: ["matchId"],
    where: { senderId: { not: userId }, OR: unseen },
    _count: true,
  });
  return Object.fromEntries(
    counts.map(({ matchId, _count }) => [matchId, _count]),
  );
}
