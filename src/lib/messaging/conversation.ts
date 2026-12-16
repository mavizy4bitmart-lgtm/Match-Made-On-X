import { getDb } from "@/lib/db";
import { toCard } from "@/lib/matching/card";
import { accountSelect } from "@/lib/matching/person";
import { activeMatchOf } from "./access";
import type { MessagePage } from "./validation";

// Every function here takes the ID of the person asking. The caller must have
// checked that they are logged in and may enter matching. Whether they may use
// this conversation is checked here, by `activeMatchOf`. The answer is the same
// for a closed conversation, someone else's, and one that never existed.

export const PAGE_SIZE = 30;

/** What the browser gets. Never add a user ID. */
export interface ShownMessage {
  number: number;
  isMine: boolean;
  body: string;
  sentAt: string;
}

export interface LoadedMessages {
  /** Oldest first. */
  messages: ShownMessage[];
  /** Whether there are more beyond these, in the direction asked for. */
  hasMore: boolean;
}

export interface Conversation extends LoadedMessages {
  displayName: string;
}

/** The other person's name and the latest messages. */
export async function loadConversation(
  userId: string,
  matchId: string,
): Promise<Conversation | null> {
  const match = await getDb().match.findFirst({
    where: { id: matchId, ...activeMatchOf(userId) },
    select: {
      firstUserId: true,
      firstUser: { select: accountSelect },
      secondUser: { select: accountSelect },
    },
  });
  if (!match) return null;
  const card = toCard(
    match.firstUserId === userId ? match.secondUser : match.firstUser,
  );
  const latest = await loadMessages(userId, matchId);
  return card && latest && { displayName: card.displayName, ...latest };
}

/** One page of messages: the latest ones unless `page` says otherwise. */
export async function loadMessages(
  userId: string,
  matchId: string,
  page?: MessagePage,
): Promise<LoadedMessages | null> {
  const isNewer = page !== undefined && "after" in page;
  const number = page && (isNewer ? { gt: page.after } : { lt: page.before });
  const match = await getDb().match.findFirst({
    where: { id: matchId, ...activeMatchOf(userId) },
    select: {
      messages: {
        where: { number },
        orderBy: { number: isNewer ? "asc" : "desc" },
        // One extra, to know whether there are more.
        take: PAGE_SIZE + 1,
      },
    },
  });
  if (!match) return null;

  const rows = match.messages.slice(0, PAGE_SIZE);
  if (!isNewer) rows.reverse();
  return {
    messages: rows.map(({ number, senderId, body, sentAt }) => ({
      number,
      isMine: senderId === userId,
      body,
      sentAt: sentAt.toISOString(),
    })),
    hasMore: match.messages.length > PAGE_SIZE,
  };
}

/** Saves a message that `messageSchema` has checked. */
export async function sendMessage(
  userId: string,
  matchId: string,
  body: string,
): Promise<"sent" | "unavailable"> {
  return getDb().$transaction(async (db) => {
    // Checks the permission and takes the next number in one statement. It also
    // locks the match until the message is saved, so messages can't share a
    // number or arrive after someone unmatches.
    const [match] = await db.match.updateManyAndReturn({
      where: { id: matchId, ...activeMatchOf(userId) },
      data: { messageCount: { increment: 1 } },
      select: { messageCount: true },
    });
    if (!match) return "unavailable";
    await db.message.create({
      data: { matchId, number: match.messageCount, senderId: userId, body },
    });
    return "sent";
  });
}

/** Remembers the latest message this person has seen. It never goes backwards. */
export async function markRead(
  userId: string,
  matchId: string,
  upTo: number,
): Promise<void> {
  const { match } = getDb();
  const where = {
    id: matchId,
    ...activeMatchOf(userId),
    messageCount: { gte: upTo },
  };
  // This person is either the first or the second, so only one of these applies.
  await match.updateMany({
    where: { ...where, firstUserId: userId, firstReadUpTo: { lt: upTo } },
    data: { firstReadUpTo: upTo },
  });
  await match.updateMany({
    where: { ...where, secondUserId: userId, secondReadUpTo: { lt: upTo } },
    data: { secondReadUpTo: upTo },
  });
}

/**
 * Closes the conversation for both people, for good. Their likes stay saved,
 * which is what keeps them from ever being suggested to each other again.
 */
export async function unmatch(
  userId: string,
  matchId: string,
  now: Date = new Date(),
): Promise<"unmatched" | "unavailable"> {
  const { count } = await getDb().match.updateMany({
    where: { id: matchId, ...activeMatchOf(userId) },
    data: { closedAt: now },
  });
  return count > 0 ? "unmatched" : "unavailable";
}
