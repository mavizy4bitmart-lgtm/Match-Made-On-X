import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeAccount } from "@/lib/matching/test-people";
import {
  loadConversation,
  loadMessages,
  markRead,
  PAGE_SIZE,
  sendMessage,
  unmatch,
} from "./conversation";
import { makeMessagingTables, type MessagingTables } from "./test-tables";
import { countUnread } from "./unread";

const store = vi.hoisted(() => ({ tables: null as unknown }));
const tables = () => store.tables as MessagingTables;

vi.mock("@/lib/db", () => ({
  getDb: () => ({
    ...tables(),
    $transaction: (work: (db: unknown) => unknown) => work(tables()),
  }),
}));
vi.mock("@/lib/auth/session", () => ({ getSession: vi.fn() }));

const MATCH = "match-1";

beforeEach(async () => {
  store.tables = makeMessagingTables((id) =>
    makeAccount({ id, profile: { displayName: `Name of ${id}` } }),
  );
  await tables().match.create({
    data: { firstUserId: "amara", secondUserId: "tunde" },
  });
  // The outsider has a match of their own, so only this conversation is closed to them.
  await tables().match.create({
    data: { firstUserId: "kofi", secondUserId: "outsider" },
  });
});

const bodies = async (userId: string) =>
  (await loadMessages(userId, MATCH))?.messages.map(({ body }) => body);

const unread = async (userId: string) =>
  (await countUnread(userId))[MATCH] ?? 0;

async function sendMany(userId: string, count: number) {
  for (let i = 1; i <= count; i++) {
    await sendMessage(userId, MATCH, `Message ${i}`);
  }
}

describe("who may use a conversation", () => {
  it("lets both people read and send", async () => {
    expect(await sendMessage("amara", MATCH, "Hello")).toBe("sent");
    expect(await sendMessage("tunde", MATCH, "Hi!")).toBe("sent");
    for (const person of ["amara", "tunde"]) {
      expect(await bodies(person)).toEqual(["Hello", "Hi!"]);
    }
    expect((await loadConversation("amara", MATCH))?.displayName).toBe(
      "Name of tunde",
    );
    expect((await loadConversation("tunde", MATCH))?.displayName).toBe(
      "Name of amara",
    );
  });

  it.each([
    ["someone else's", "outsider", MATCH],
    ["one that doesn't exist", "amara", "no-such-match"],
  ])("refuses %s, always in the same way", async (_which, userId, matchId) => {
    await sendMessage("amara", MATCH, "Private");
    const before = structuredClone(tables().matches);

    expect(await loadConversation(userId, matchId)).toBeNull();
    expect(await loadMessages(userId, matchId)).toBeNull();
    expect(await loadMessages(userId, matchId, { after: 0 })).toBeNull();
    expect(await loadMessages(userId, matchId, { before: 9 })).toBeNull();
    expect(await sendMessage(userId, matchId, "Hi")).toBe("unavailable");
    expect(await unmatch(userId, matchId)).toBe("unavailable");
    await markRead(userId, matchId, 1);

    expect(tables().matches).toEqual(before);
    expect(tables().messages).toHaveLength(1);
  });

  it("never gives the browser a user ID", async () => {
    await sendMessage("amara", MATCH, "Hello");
    const shown = JSON.stringify(await loadMessages("tunde", MATCH));
    expect(shown).not.toContain("amara");
    expect(shown).not.toContain("tunde");
  });
});

describe("unmatching", () => {
  it.each(["amara", "tunde"])(
    "closes the conversation for both when %s does it",
    async (person) => {
      await sendMessage("amara", MATCH, "Hello");
      await sendMessage("tunde", MATCH, "Hi");
      expect(await unmatch(person, MATCH)).toBe("unmatched");

      for (const userId of ["amara", "tunde"]) {
        expect(await loadConversation(userId, MATCH)).toBeNull();
        expect(await loadMessages(userId, MATCH)).toBeNull();
        expect(await sendMessage(userId, MATCH, "Wait")).toBe("unavailable");
        expect(await unread(userId)).toBe(0);
      }
      expect(tables().messages).toHaveLength(2);
    },
  );

  it("works only once", async () => {
    const first = new Date("2026-06-01T00:00:00Z");
    await unmatch("amara", MATCH, first);
    expect(await unmatch("tunde", MATCH)).toBe("unavailable");
    expect(tables().matches[0].closedAt).toEqual(first);
  });

  it("leaves other matches open", async () => {
    await unmatch("amara", MATCH);
    expect(await sendMessage("outsider", "match-2", "Hello")).toBe("sent");
  });
});

describe("pages of messages", () => {
  it("starts with the latest, oldest first, and goes back to the beginning", async () => {
    await sendMany("amara", PAGE_SIZE + 5);
    const latest = await loadMessages("tunde", MATCH);
    expect(latest?.hasMore).toBe(true);
    expect(latest?.messages.map((m) => m.number)).toEqual(
      Array.from({ length: PAGE_SIZE }, (_, i) => i + 6),
    );

    const older = await loadMessages("tunde", MATCH, { before: 6 });
    expect(older?.hasMore).toBe(false);
    expect(older?.messages.map((m) => m.number)).toEqual([1, 2, 3, 4, 5]);
  });

  it("gives only newer ones, without skipping any when there are many", async () => {
    await sendMany("amara", PAGE_SIZE + 5);
    const next = await loadMessages("tunde", MATCH, { after: 2 });
    expect(next?.hasMore).toBe(true);
    expect(next?.messages[0].number).toBe(3);
    expect(next?.messages.at(-1)?.number).toBe(PAGE_SIZE + 2);

    const none = await loadMessages("tunde", MATCH, { after: PAGE_SIZE + 5 });
    expect(none).toEqual({ messages: [], hasMore: false });
  });

  it("has no more when a page is exactly full", async () => {
    await sendMany("amara", PAGE_SIZE);
    expect((await loadMessages("tunde", MATCH))?.hasMore).toBe(false);
  });
});

describe("unread messages", () => {
  it("counts only the other person's, until they are read", async () => {
    await sendMany("amara", 3);
    await sendMessage("tunde", MATCH, "Hi");
    expect(await unread("tunde")).toBe(3);
    expect(await unread("amara")).toBe(1);

    await markRead("tunde", MATCH, 2);
    expect(await unread("tunde")).toBe(1);
    expect(await unread("amara")).toBe(1);
    await markRead("tunde", MATCH, 4);
    expect(await unread("tunde")).toBe(0);
  });

  it("never go back to unread", async () => {
    await sendMany("amara", 3);
    await markRead("tunde", MATCH, 3);
    await markRead("tunde", MATCH, 1);
    expect(await unread("tunde")).toBe(0);
  });

  it("can't be marked as read before they are sent", async () => {
    await markRead("tunde", MATCH, 100);
    await sendMessage("amara", MATCH, "Hello");
    expect(await unread("tunde")).toBe(1);
  });
});
