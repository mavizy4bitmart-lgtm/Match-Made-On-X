import type { Prisma } from "@/generated/prisma/client";
import type { Decision } from "@/generated/prisma/enums";
import { birthDatesAround } from "@/lib/auth/age";
import { requireVerifiedUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { requireReadiness } from "@/lib/readiness/readiness";
import { type PersonCard, toCard } from "./card";
import { areCompatible } from "./filters";
import { pairOf } from "./matches";
import { accountSelect, type MatchPerson, toMatchPerson } from "./person";
import { getReasons, type Reason } from "./reasons";
import { countriesNear } from "./regions";
import { rank } from "./score";

export const DAILY_LIMIT = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface Suggestion {
  id: string;
  card: PersonCard;
  reasons: Reason[];
}

export interface Today {
  /** Those still waiting for a like or a pass, best first. */
  suggestions: Suggestion[];
  /** Whether anyone was suggested today, including people already answered. */
  hadAny: boolean;
  /** When the next day's suggestions can arrive. */
  nextAt: Date;
}

/**
 * The logged-in person's suggestions for today, chosen on their first visit of
 * the day. It takes no user ID, so it can't be asked for anyone else's. For
 * Server Components.
 */
export async function getTodaysSuggestions(): Promise<Today> {
  await requireReadiness();
  const { id } = await requireVerifiedUser();
  return prepareToday(id);
}

/** Only `getTodaysSuggestions` and tests should call this: it doesn't check who is asking. */
export async function prepareToday(
  userId: string,
  now: Date = new Date(),
): Promise<Today> {
  const today = new Date(Math.floor(now.getTime() / DAY_MS) * DAY_MS);
  const nextAt = new Date(today.getTime() + DAY_MS);

  return getDb().$transaction(async (db) => {
    // Two tabs opened at once must not both choose people: one waits here.
    await db.$queryRaw`SELECT 1 FROM "profile" WHERE "userId" = ${userId} FOR UPDATE`;

    // Unanswered suggestions last one day. These people can be suggested again.
    await db.suggestion.deleteMany({
      where: { userId, decision: null, suggestedOn: { lt: today } },
    });

    const me = await findPerson(db, userId, now);
    if (!me) return { suggestions: [], hadAny: false, nextAt };

    // Counts people who no longer fit as well, so that changing preferences
    // can't be used to see more than the daily limit.
    const givenToday = await db.suggestion.count({
      where: { userId, suggestedOn: today },
    });
    const newcomers =
      givenToday < DAILY_LIMIT
        ? (await findCandidates(db, me, now)).slice(0, DAILY_LIMIT - givenToday)
        : [];
    if (newcomers.length > 0) {
      await db.suggestion.createMany({
        data: newcomers.map(({ id }) => ({
          userId,
          candidateId: id,
          suggestedOn: today,
        })),
      });
    }

    return {
      suggestions: await findUnanswered(db, me, now),
      hadAny: givenToday + newcomers.length > 0,
      nextAt,
    };
  });
}

type Db = Prisma.TransactionClient;

async function findPerson(
  db: Db,
  id: string,
  now: Date,
): Promise<MatchPerson | null> {
  const account = await db.user.findUnique({
    where: { id },
    select: accountSelect,
  });
  return account && toMatchPerson(account, now);
}

/** Everyone who could be suggested to this person, best first. */
async function findCandidates(
  db: Db,
  me: MatchPerson,
  now: Date,
): Promise<MatchPerson[]> {
  const { profile } = me;
  // This only saves loading people who can't fit. `toMatchPerson` and
  // `areCompatible` decide, so nothing here may be stricter than they are.
  const accounts = await db.user.findMany({
    where: {
      id: { not: me.id },
      dateOfBirth: birthDatesAround(profile.ageMin, profile.ageMax, now),
      profile: {
        gender: { in: profile.seeking.genders },
        seeking: { genders: { has: profile.gender } },
        ageMin: { lte: me.age },
        ageMax: { gte: me.age },
        country: { in: countriesToSearch(me) },
      },
      readiness: { isNot: null },
      // Never anyone I've liked or passed, or already have in today's list.
      suggestedTo: { none: { userId: me.id } },
      // Nor anyone who has passed on me: we could never match.
      suggestions: { none: { candidateId: me.id, decision: "PASSED" } },
    },
    select: accountSelect,
  });

  const candidates = accounts
    .map((account) => toMatchPerson(account, now))
    .filter((person) => person !== null)
    .filter((person) => areCompatible(me, person));
  return rank(me, candidates);
}

function countriesToSearch({ profile }: MatchPerson): string[] | undefined {
  switch (profile.searchArea) {
    case "MY_COUNTRY":
      return [profile.country];
    case "MY_REGION":
      return countriesNear(profile.country);
    case "ANYWHERE":
      return undefined;
  }
}

/**
 * Checks every filter again, because either person may have changed their
 * answers, failed the gate, or withdrawn consent since the list was made.
 */
async function findUnanswered(
  db: Db,
  me: MatchPerson,
  now: Date,
): Promise<Suggestion[]> {
  const rows = await db.suggestion.findMany({
    where: { userId: me.id, decision: null },
    select: { id: true, candidate: { select: accountSelect } },
  });
  const suggestionIds = new Map(rows.map((r) => [r.candidate.id, r.id]));
  const people = rows
    .map(({ candidate }) => toMatchPerson(candidate, now))
    .filter((person) => person !== null)
    .filter((person) => areCompatible(me, person));

  return rank(me, people).flatMap((person) => {
    const id = suggestionIds.get(person.id);
    const card = toCard(person, now);
    return id && card ? [{ id, card, reasons: getReasons(me, person) }] : [];
  });
}

export type DecisionResult = "matched" | "liked" | "passed" | "unavailable";

/**
 * Saves a like or a pass on one of this person's own unanswered suggestions.
 * The second of two likes creates the match.
 * The caller must have checked that they are logged in and may enter matching.
 */
export async function decide(
  userId: string,
  suggestionId: string,
  decision: Decision,
  now: Date = new Date(),
): Promise<DecisionResult> {
  return getDb().$transaction(async (db) => {
    const unanswered = { id: suggestionId, userId, decision: null };
    const row = await db.suggestion.findFirst({
      where: unanswered,
      select: {
        candidateId: true,
        user: { select: accountSelect },
        candidate: { select: accountSelect },
      },
    });
    if (!row) return "unavailable";

    if (decision === "LIKED") {
      // They may have left matching since this page was opened.
      const me = toMatchPerson(row.user, now);
      const other = toMatchPerson(row.candidate, now);
      if (!me || !other || !areCompatible(me, other)) return "unavailable";

      // When two people like each other at the same moment, one waits here and
      // then sees the other's like. Always in the same order, so neither waits
      // for the other forever.
      await db.$queryRaw`
        SELECT 1 FROM "profile" WHERE "userId" IN (${userId}, ${row.candidateId})
        ORDER BY "userId" FOR UPDATE`;
    }

    // Only if it is still unanswered, so a second click can't change the first.
    const { count } = await db.suggestion.updateMany({
      where: unanswered,
      data: { decision, decidedAt: now },
    });
    if (count === 0) return "unavailable";
    if (decision === "PASSED") return "passed";

    const likedBack = await db.suggestion.findFirst({
      where: {
        userId: row.candidateId,
        candidateId: userId,
        decision: "LIKED",
      },
      select: { id: true },
    });
    if (!likedBack) return "liked";

    await db.match.create({
      data: { ...pairOf(userId, row.candidateId), createdAt: now },
    });
    return "matched";
  });
}
