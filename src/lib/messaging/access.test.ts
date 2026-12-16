import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeAccount } from "@/lib/matching/test-people";
import { findMessagingUser } from "./access";

const getSession = vi.hoisted(() => vi.fn());
const findUnique = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/session", () => ({ getSession }));
vi.mock("@/lib/db", () => ({ getDb: () => ({ user: { findUnique } }) }));

const ready = () =>
  makeAccount({ id: "amara", readiness: { answeredAt: new Date() } });

beforeEach(() => {
  getSession.mockResolvedValue({ user: { id: "amara", emailVerified: true } });
  findUnique.mockResolvedValue(ready());
});

describe("who may ask for messages", () => {
  it("allows someone who may enter matching", async () => {
    expect(await findMessagingUser()).toBe("amara");
  });

  it("refuses someone who isn't logged in", async () => {
    getSession.mockResolvedValue(null);
    expect(await findMessagingUser()).toBeNull();
  });

  it("refuses an unconfirmed email", async () => {
    getSession.mockResolvedValue({
      user: { id: "amara", emailVerified: false },
    });
    expect(await findMessagingUser()).toBeNull();
  });

  it("refuses an unfinished profile", async () => {
    findUnique.mockResolvedValue({ ...ready(), profile: null });
    expect(await findMessagingUser()).toBeNull();
  });

  it("refuses readiness answers that don't pass, or are too old", async () => {
    const separated = ready();
    separated.readiness!.currentStatus = "SEPARATED";
    findUnique.mockResolvedValue(separated);
    expect(await findMessagingUser()).toBeNull();

    const outdated = ready();
    outdated.readiness!.answeredAt = new Date("2020-01-01");
    findUnique.mockResolvedValue(outdated);
    expect(await findMessagingUser()).toBeNull();
  });
});
