import { requireVerifiedUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { requireReadiness } from "@/lib/readiness/readiness";
import { type PersonCard, toCard } from "./card";
import { accountSelect } from "./person";

export interface Match {
  /** The viewer's own suggestion, which is safe to show in the page's source. */
  id: string;
  card: PersonCard;
}

/**
 * The logged-in person's matches, newest first. It takes no user ID, so it can't
 * be asked for anyone else's. For Server Components.
 */
export async function getOwnMatches(): Promise<Match[]> {
  await requireReadiness();
  const { id } = await requireVerifiedUser();
  return findMatches(id);
}

/**
 * Two people match when each has liked the other. The match stays even if their
 * answers stop fitting. Only `getOwnMatches` and tests should call this: it
 * doesn't check who is asking.
 */
export async function findMatches(userId: string): Promise<Match[]> {
  const theirLike = { candidateId: userId, decision: "LIKED" } as const;
  const rows = await getDb().suggestion.findMany({
    where: {
      userId,
      decision: "LIKED",
      candidate: { suggestions: { some: theirLike } },
    },
    select: {
      id: true,
      decidedAt: true,
      candidate: {
        select: {
          ...accountSelect,
          suggestions: { where: theirLike, select: { decidedAt: true } },
        },
      },
    },
  });

  return rows
    .map(({ id, decidedAt, candidate }) => ({
      id,
      card: toCard(candidate),
      // They matched when the second of them said yes.
      matchedAt: Math.max(
        ...[{ decidedAt }, ...candidate.suggestions].map(
          (like) => like.decidedAt?.getTime() ?? 0,
        ),
      ),
    }))
    .sort((a, b) => b.matchedAt - a.matchedAt || (a.id < b.id ? -1 : 1))
    .flatMap(({ id, card }) => (card ? [{ id, card }] : []));
}
