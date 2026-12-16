import type { Match, Message } from "@/generated/prisma/client";
import type { Account } from "@/lib/matching/person";

type Row = Match | Message;
type Where = Record<string, unknown>;

/** Whether a row fits a Prisma filter, for the few kinds of filter we use here. */
function fits(row: Row, where: Where = {}): boolean {
  return Object.entries(where).every(([key, wanted]) => {
    if (wanted === undefined) return true;
    if (key === "OR") return (wanted as Where[]).some((w) => fits(row, w));
    const value = (row as unknown as Where)[key];
    if (wanted === null || typeof wanted !== "object") return value === wanted;
    return Object.entries(wanted).every(([operator, limit]) => {
      if (limit === undefined) return true;
      switch (operator) {
        case "not":
          return value !== limit;
        case "gt":
          return (value as number) > limit;
        case "gte":
          return (value as number) >= limit;
        case "lt":
          return (value as number) < limit;
        default:
          throw new Error(`The stand-in database doesn't know "${operator}"`);
      }
    });
  });
}

/** For unit tests: stands in for the `match` and `message` tables. The browser tests check the real ones. */
export function makeMessagingTables(
  findAccount: (id: string) => Account | undefined,
) {
  const matches: Match[] = [];
  const messages: Message[] = [];

  interface Query {
    where: Where;
    select?: { messages?: { where?: Where; orderBy: object; take: number } };
    data?: Record<string, unknown>;
  }

  const withRelations = (row: Match, { select }: Query) => {
    const wanted = select?.messages;
    const newestFirst =
      wanted && "number" in wanted.orderBy && wanted.orderBy.number === "desc";
    return {
      ...row,
      firstUser: findAccount(row.firstUserId),
      secondUser: findAccount(row.secondUserId),
      messages: wanted
        ? messages
            .filter((m) => m.matchId === row.id && fits(m, wanted.where))
            .sort((a, b) =>
              newestFirst ? b.number - a.number : a.number - b.number,
            )
            .slice(0, wanted.take)
        : undefined,
    };
  };
  const find = (query: Query) =>
    matches
      .filter((row) => fits(row, query.where))
      .map((row) => withRelations(row, query));
  const update = ({ where, data = {} }: Query) => {
    const found = matches.filter((row) => fits(row, where));
    for (const row of found) {
      const { messageCount, ...plain } = data;
      Object.assign(row, plain);
      if (messageCount) row.messageCount++;
    }
    return found;
  };

  return {
    matches,
    messages,
    match: {
      create: async ({ data }: { data: Partial<Match> }) => {
        matches.push({
          id: `match-${matches.length + 1}`,
          firstUserId: "",
          secondUserId: "",
          createdAt: new Date(0),
          closedAt: null,
          messageCount: 0,
          firstReadUpTo: 0,
          secondReadUpTo: 0,
          ...data,
        });
      },
      findFirst: async (query: Query) => find(query)[0] ?? null,
      findMany: async (query: Query) => find(query),
      updateMany: async (query: Query) => ({ count: update(query).length }),
      updateManyAndReturn: async (query: Query) =>
        update(query).map((row) => ({ ...row })),
    },
    message: {
      create: async ({ data }: { data: Omit<Message, "sentAt"> }) => {
        messages.push({ sentAt: new Date(), ...data });
      },
      groupBy: async ({ where }: Query) => {
        const counts = new Map<string, number>();
        for (const { matchId } of messages.filter((m) => fits(m, where))) {
          counts.set(matchId, (counts.get(matchId) ?? 0) + 1);
        }
        return [...counts].map(([matchId, _count]) => ({ matchId, _count }));
      },
    },
  };
}

export type MessagingTables = ReturnType<typeof makeMessagingTables>;
