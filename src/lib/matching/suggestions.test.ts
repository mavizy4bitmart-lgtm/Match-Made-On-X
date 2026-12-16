import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Decision } from "@/generated/prisma/enums";
import { unmatch } from "@/lib/messaging/conversation";
import {
  makeMessagingTables,
  type MessagingTables,
} from "@/lib/messaging/test-tables";
import { findMatches } from "./matches";
import type { Account } from "./person";
import { DAILY_LIMIT, decide, prepareToday } from "./suggestions";
import { makeAccount, NOW, seeking } from "./test-people";

interface Row {
  id: string;
  userId: string;
  candidateId: string;
  suggestedOn: Date;
  decision: Decision | null;
  decidedAt: Date | null;
}

// Stands in for the database, with just enough behaviour to follow several days.
// The browser tests check the real one.
const store = vi.hoisted(() => ({
  accounts: [] as Account[],
  rows: [] as Row[],
  tables: null as unknown,
}));
const tables = () => store.tables as MessagingTables;

vi.mock("@/lib/db", () => {
  type Where = Record<string, unknown>;
  const matches = (where: Where) => (row: Row) =>
    Object.entries(where).every(([key, wanted]) => {
      const value = row[key as keyof Row];
      if (wanted instanceof Date) {
        return value instanceof Date && value.getTime() === wanted.getTime();
      }
      if (wanted && typeof wanted === "object" && "lt" in wanted) {
        return value! < (wanted as { lt: Date }).lt;
      }
      // Relations are checked in the browser tests.
      return typeof wanted === "object" && wanted ? true : value === wanted;
    });
  const account = (id: string) =>
    store.accounts.find((person) => person.id === id);
  const withPeople = (row: Row) => ({
    ...row,
    user: account(row.userId),
    candidate: {
      ...account(row.candidateId),
      suggestions: store.rows.filter(
        ({ userId, candidateId, decision }) =>
          userId === row.candidateId &&
          candidateId === row.userId &&
          decision === "LIKED",
      ),
    },
  });

  const db = {
    $queryRaw: async () => [],
    $transaction: (work: (tx: unknown) => unknown) => work(db),
    get match() {
      return tables().match;
    },
    get message() {
      return tables().message;
    },
    user: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        account(where.id),
      findMany: async ({ where }: { where: { id: { not: string } } }) => {
        const me = where.id.not;
        return store.accounts.filter(
          ({ id }) =>
            id !== me &&
            !store.rows.some((r) => r.userId === me && r.candidateId === id) &&
            !store.rows.some(
              (r) =>
                r.userId === id &&
                r.candidateId === me &&
                r.decision === "PASSED",
            ),
        );
      },
    },
    suggestion: {
      count: async ({ where }: { where: Where }) =>
        store.rows.filter(matches(where)).length,
      createMany: async ({ data }: { data: Partial<Row>[] }) => {
        for (const row of data) {
          store.rows.push({
            id: `${row.userId}>${row.candidateId}`,
            decision: null,
            decidedAt: null,
            ...row,
          } as Row);
        }
      },
      deleteMany: async ({ where }: { where: Where }) => {
        const old = matches(where);
        store.rows = store.rows.filter((row) => !old(row));
      },
      findMany: async ({ where }: { where: Where }) =>
        store.rows.filter(matches(where)).map(withPeople),
      findFirst: async ({ where }: { where: Where }) =>
        store.rows.filter(matches(where)).map(withPeople)[0] ?? null,
      updateMany: async ({ where, data }: { where: Where; data: object }) => {
        const found = store.rows.filter(matches(where));
        for (const row of found) Object.assign(row, data);
        return { count: found.length };
      },
    },
  };
  return { getDb: () => db };
});
vi.mock("@/lib/auth/session", () => ({ requireVerifiedUser: vi.fn() }));
vi.mock("@/lib/readiness/readiness", () => ({ requireReadiness: vi.fn() }));

const TOMORROW = new Date(NOW.getTime() + 24 * 60 * 60 * 1000);

const me = () => makeAccount({ id: "me" });
const manAged = (age: number, id: string) =>
  makeAccount({
    id,
    age,
    profile: { displayName: id, gender: "MAN", seeking: seeking("WOMAN") },
  });

const namesOn = async (now: Date, userId = "me") =>
  (await prepareToday(userId, now)).suggestions.map(
    ({ card }) => card.displayName,
  );

/** Answers the first suggestion and says whose it was. */
async function answerFirst(decision: Decision, now = NOW): Promise<string> {
  const [first] = (await prepareToday("me", now)).suggestions;
  await decide("me", first.id, decision, now);
  return first.card.displayName;
}

beforeEach(() => {
  store.rows = [];
  store.tables = makeMessagingTables((id) =>
    store.accounts.find((person) => person.id === id),
  );
  store.accounts = [
    me(),
    ...Array.from({ length: 12 }, (_, i) => manAged(30, `man-${i}`)),
  ];
});

describe("the daily limit", () => {
  it("gives five people, and the same ones on every visit that day", async () => {
    const first = await namesOn(NOW);
    expect(first).toHaveLength(DAILY_LIMIT);
    expect(await namesOn(NOW)).toEqual(first);
    expect(store.rows).toHaveLength(DAILY_LIMIT);
  });

  it("gives no more after all five are answered, until the next day", async () => {
    const answered: string[] = [];
    for (let i = 0; i < DAILY_LIMIT; i++) {
      answered.push(await answerFirst(i % 2 ? "LIKED" : "PASSED"));
    }
    expect(await prepareToday("me", NOW)).toEqual({
      suggestions: [],
      hadAny: true,
      nextAt: new Date("2026-06-16T00:00:00Z"),
    });

    const next = await namesOn(TOMORROW);
    expect(next).toHaveLength(DAILY_LIMIT);
    expect(next.filter((name) => answered.includes(name))).toEqual([]);
  });

  it("can't be avoided by changing preferences", async () => {
    store.accounts = [
      me(),
      ...Array.from({ length: 5 }, (_, i) => manAged(30, `younger-${i}`)),
      ...Array.from({ length: 5 }, (_, i) => manAged(40, `older-${i}`)),
    ];
    const preferAges = (ageMin: number, ageMax: number) =>
      Object.assign(store.accounts[0].profile!, { ageMin, ageMax });

    preferAges(30, 30);
    expect(await namesOn(NOW)).toHaveLength(5);
    preferAges(40, 40);
    expect(await namesOn(NOW)).toEqual([]);
    // They come back if the preference does: nothing was lost.
    preferAges(30, 30);
    expect(await namesOn(NOW)).toHaveLength(5);
  });

  it("lets newcomers fill a list that wasn't full", async () => {
    store.accounts = [me(), manAged(30, "first")];
    expect(await namesOn(NOW)).toEqual(["first"]);
    store.accounts.push(manAged(30, "second"));
    expect((await namesOn(NOW)).sort()).toEqual(["first", "second"]);
  });
});

describe("unanswered suggestions", () => {
  it("are removed after the day ends, and can come back", async () => {
    const first = await namesOn(NOW);
    // The ranking is fixed, so with the same people it picks the same five.
    expect(await namesOn(TOMORROW)).toEqual(first);
    expect(store.rows).toHaveLength(DAILY_LIMIT);
    expect(store.rows[0].suggestedOn).toEqual(new Date("2026-06-16"));
  });

  it("disappear at once when someone leaves matching", async () => {
    const [first, ...others] = await namesOn(NOW);
    const leaver = store.accounts.find(({ id }) => id === first)!;
    leaver.profile!.seeking = null;
    expect(await namesOn(NOW)).toEqual(others);
  });
});

describe("people already decided on", () => {
  it.each(["LIKED", "PASSED"] as const)(
    "are never suggested again once %s",
    async (decision) => {
      store.accounts = [me(), manAged(30, "only one")];
      await answerFirst(decision);
      expect(await namesOn(NOW)).toEqual([]);
      expect(await namesOn(TOMORROW)).toEqual([]);
    },
  );

  it("aren't suggested to the person they passed on", async () => {
    store.accounts = [me(), manAged(30, "only one")];
    const [mine] = (await prepareToday("only one", NOW)).suggestions;
    await decide("only one", mine.id, "PASSED", NOW);
    expect(await namesOn(NOW)).toEqual([]);
  });
});

describe("people outside matching", () => {
  it("get no suggestions, and are never suggested", async () => {
    store.accounts = [me(), manAged(30, "separated")];
    store.accounts[1].readiness!.currentStatus = "SEPARATED";
    expect(await namesOn(NOW)).toEqual([]);
    expect(await namesOn(NOW, "separated")).toEqual([]);
    expect(store.rows).toEqual([]);
  });
});

describe("liking and passing", () => {
  beforeEach(() => {
    store.accounts = [me(), manAged(30, "him")];
  });
  const suggestionOf = async (userId: string) =>
    (await prepareToday(userId, NOW)).suggestions[0].id;

  it("makes a match for both people when both like", async () => {
    const mine = await suggestionOf("me");
    const his = await suggestionOf("him");
    expect(await decide("me", mine, "LIKED", NOW)).toBe("liked");
    expect(tables().matches).toEqual([]);
    expect(await decide("him", his, "LIKED", NOW)).toBe("matched");
    // One row, whoever said yes last, with the lower ID first.
    expect(tables().matches).toMatchObject([
      { firstUserId: "him", secondUserId: "me", closedAt: null },
    ]);
    for (const person of ["me", "him"]) {
      expect(await findMatches(person)).toHaveLength(1);
    }
  });

  it("makes no match when one person passes", async () => {
    const mine = await suggestionOf("me");
    const his = await suggestionOf("him");
    expect(await decide("me", mine, "LIKED", NOW)).toBe("liked");
    expect(await decide("him", his, "PASSED", NOW)).toBe("passed");
    expect(tables().matches).toEqual([]);
  });

  it("never suggests two people again after they unmatch", async () => {
    const mine = await suggestionOf("me");
    const his = await suggestionOf("him");
    await decide("me", mine, "LIKED", NOW);
    await decide("him", his, "LIKED", NOW);
    expect(await unmatch("me", tables().matches[0].id)).toBe("unmatched");

    for (const person of ["me", "him"]) {
      expect(await findMatches(person)).toEqual([]);
      expect(await namesOn(NOW, person)).toEqual([]);
      expect(await namesOn(TOMORROW, person)).toEqual([]);
    }
  });

  it("works only on your own suggestions", async () => {
    const his = await suggestionOf("him");
    expect(await decide("me", his, "LIKED", NOW)).toBe("unavailable");
    expect(store.rows[0].decision).toBeNull();
  });

  it("can't be changed afterwards", async () => {
    const mine = await suggestionOf("me");
    await decide("me", mine, "PASSED", NOW);
    expect(await decide("me", mine, "LIKED", NOW)).toBe("unavailable");
    expect(store.rows[0].decision).toBe("PASSED");
  });

  it("refuses a like for someone who no longer fits, but allows a pass", async () => {
    const mine = await suggestionOf("me");
    store.accounts[1].profile!.ageMin = 31;
    expect(await decide("me", mine, "LIKED", NOW)).toBe("unavailable");
    expect(store.rows[0].decision).toBeNull();
    expect(await decide("me", mine, "PASSED", NOW)).toBe("passed");
  });
});

describe("the list of matches", () => {
  const day = (date: number) => new Date(Date.UTC(2026, 5, date));
  const names = async () =>
    (await findMatches("me")).map((m) => m.card.displayName);

  async function like(userId: string, candidateId: string, date: number) {
    const id = `${userId}>${candidateId}`;
    store.rows.push({
      id,
      userId,
      candidateId,
      suggestedOn: new Date(0),
      decision: null,
      decidedAt: null,
    });
    await decide(userId, id, "LIKED", day(date));
  }

  beforeEach(async () => {
    for (const person of store.accounts) person.readiness!.answeredAt = day(1);
    await like("me", "man-1", 1);
    await like("man-2", "me", 4);
    await like("me", "man-2", 5);
    await like("man-1", "me", 9);
  });

  it("puts the newest match first, dated by the second like", async () => {
    expect(await names()).toEqual(["man-1", "man-2"]);
    expect(tables().matches.map((match) => match.createdAt)).toEqual([
      day(5),
      day(9),
    ]);
  });

  it("moves a match up when a message arrives", async () => {
    const [match] = tables().matches;
    tables().messages.push({
      matchId: match.id,
      number: 1,
      senderId: "man-2",
      body: "Hello",
      sentAt: day(10),
    });
    match.messageCount = 1;
    expect(await names()).toEqual(["man-2", "man-1"]);
  });
});
