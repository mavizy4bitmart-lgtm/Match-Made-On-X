import { describe, expect, it, vi } from "vitest";
import { areCompatible } from "@/lib/matching/filters";
import { type MatchPerson, toMatchPerson } from "@/lib/matching/person";
import { DAILY_LIMIT } from "@/lib/matching/suggestions";
import { messageSchema } from "@/lib/messaging/validation";
import { DEMO_MATCHES } from "./demo-conversations";
import { toAccount } from "./demo-account";
import { DEMO_LOGIN, DEMO_PEOPLE } from "./demo-profiles";

// These load Next.js, which unit tests run without.
vi.mock("@/lib/auth/session", () => ({}));
vi.mock("@/lib/readiness/readiness", () => ({}));

const inMatching = new Map<string, MatchPerson>();
for (const person of DEMO_PEOPLE) {
  const matchPerson = toMatchPerson(toAccount(person));
  if (matchPerson) inMatching.set(person.id, matchPerson);
}
const login = inMatching.get(DEMO_LOGIN.id)!;

describe("demo matches", () => {
  it.each(DEMO_MATCHES)("$with could really have matched", ({ otherId }) => {
    expect(areCompatible(login, inMatching.get(otherId)!)).toBe(true);
  });

  it.each(DEMO_MATCHES)(
    "$with has messages the app would accept",
    ({ messages, unread }) => {
      for (const { body } of messages) {
        expect(messageSchema.parse(body)).toBe(body);
      }
      // Only messages from the other person can be unread.
      const latest = messages.slice(messages.length - unread);
      expect(latest.every(({ from }) => from === "other")).toBe(true);
    },
  );

  it("cover read, unread, and empty conversations", () => {
    expect(DEMO_MATCHES.some((m) => m.unread > 0)).toBe(true);
    expect(DEMO_MATCHES.some((m) => m.messages.length === 0)).toBe(true);
    expect(
      DEMO_MATCHES.some((m) => m.messages.length > 0 && m.unread === 0),
    ).toBe(true);
  });

  it("leave more than a day of suggestions", () => {
    const matched = new Set(DEMO_MATCHES.map(({ otherId }) => otherId));
    const left = [...inMatching.values()].filter(
      (person) => !matched.has(person.id) && areCompatible(login, person),
    );
    expect(left.length).toBeGreaterThan(DAILY_LIMIT);
  });
});
