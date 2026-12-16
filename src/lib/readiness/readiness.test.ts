import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { saveReadiness } from "./readiness";
import { passingAnswers } from "./test-answers";

// Stands in for the database. The browser tests check the real one.
const readiness = vi.hoisted(() => ({
  findUnique: vi.fn(),
  create: vi.fn(),
  updateMany: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getDb: () => ({ readiness }) }));
vi.mock("@/lib/profile/profile", () => ({ requireCompleteProfile: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireVerifiedUser: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({ redirect: vi.fn() }));

const userId = "user-1";
const now = new Date("2026-06-30T12:00:00.000Z");
const daysAgo = (days: number) =>
  new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
const failing = { ...passingAnswers, acceptsStandards: false };

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ now });
  readiness.updateMany.mockResolvedValue({ count: 1 });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("saving answers", () => {
  it("creates the first ones", async () => {
    readiness.findUnique.mockResolvedValue(null);

    expect(await saveReadiness(userId, failing)).toBe("saved");
    expect(readiness.create).toHaveBeenCalledWith({
      data: { userId, ...failing, answeredAt: now },
    });
  });

  it("is refused while the person has to wait", async () => {
    readiness.findUnique.mockResolvedValue({
      ...failing,
      answeredAt: daysAgo(29),
    });

    expect(await saveReadiness(userId, passingAnswers)).toBe("refused");
    expect(readiness.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    ["after a failure 30 days ago", failing, 30],
    ["after a pass a moment ago", passingAnswers, 0],
  ])("is allowed %s, and restarts the clock", async (_when, old, days) => {
    const answeredAt = daysAgo(days);
    readiness.findUnique.mockResolvedValue({ ...old, answeredAt });

    expect(await saveReadiness(userId, passingAnswers)).toBe("saved");
    expect(readiness.updateMany).toHaveBeenCalledWith({
      where: { userId, answeredAt },
      data: { ...passingAnswers, answeredAt: now },
    });
  });

  it("is refused if another tab changed the answers meanwhile", async () => {
    readiness.findUnique.mockResolvedValue({
      ...passingAnswers,
      answeredAt: daysAgo(1),
    });
    readiness.updateMany.mockResolvedValue({ count: 0 });

    expect(await saveReadiness(userId, passingAnswers)).toBe("refused");
  });

  it("is refused if another tab gave the first answers meanwhile", async () => {
    readiness.findUnique.mockResolvedValue(null);
    readiness.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("duplicate", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    expect(await saveReadiness(userId, passingAnswers)).toBe("refused");
  });

  it("doesn't hide other database errors", async () => {
    readiness.findUnique.mockResolvedValue(null);
    readiness.create.mockRejectedValue(new Error("connection lost"));

    await expect(saveReadiness(userId, passingAnswers)).rejects.toThrow(
      "connection lost",
    );
  });
});
