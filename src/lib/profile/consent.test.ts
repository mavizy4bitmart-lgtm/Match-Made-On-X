import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_VERSIONS,
  saveFaith,
  saveSeeking,
  withdrawConsent,
} from "./consent";
import type { FaithAnswers } from "./validation";

// Stands in for the database. The browser tests check the real one.
const db = vi.hoisted(() => ({
  profile: { upsert: vi.fn() },
  profileSeeking: { updateMany: vi.fn(), deleteMany: vi.fn() },
  profileFaith: { updateMany: vi.fn(), deleteMany: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ getDb: () => db }));

const userId = "user-1";
const nothing: FaithAnswers = {
  faith: null,
  faithOther: null,
  importance: null,
  acceptedFaiths: [],
};

const saves = [
  {
    section: "seeking",
    table: db.profileSeeking,
    save: (consented: boolean) =>
      saveSeeking(userId, { genders: ["MAN"] }, consented),
  },
  {
    section: "faith",
    table: db.profileFaith,
    save: (consented: boolean) =>
      saveFaith(userId, { ...nothing, faith: "HINDU" }, consented),
  },
] as const;

beforeEach(() => {
  vi.resetAllMocks();
});

describe.each(saves)("saving $section", ({ section, table, save }) => {
  it("stores nothing without consent", async () => {
    table.updateMany.mockResolvedValue({ count: 0 });

    expect(await save(false)).toBe("consentRequired");
    expect(db.profile.upsert).not.toHaveBeenCalled();
  });

  it("accepts earlier consent only for the current wording", async () => {
    table.updateMany.mockResolvedValue({ count: 1 });

    expect(await save(false)).toBe("saved");
    expect(table.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId, consentVersion: CONSENT_VERSIONS[section] },
      }),
    );
  });

  it("records when consent was given, and to which wording", async () => {
    expect(await save(true)).toBe("saved");
    expect(db.profile.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId },
        create: {
          userId,
          [section]: {
            create: expect.objectContaining({
              consentVersion: CONSENT_VERSIONS[section],
              consentedAt: expect.any(Date),
            }),
          },
        },
      }),
    );
  });
});

describe("faith", () => {
  it.each<Partial<FaithAnswers>>([
    { faith: "ATHEIST" },
    { importance: "NOT_IMPORTANT" },
    { acceptedFaiths: ["JAIN"] },
  ])("needs consent for %j", async (answer) => {
    db.profileFaith.updateMany.mockResolvedValue({ count: 0 });
    expect(await saveFaith(userId, { ...nothing, ...answer }, false)).toBe(
      "consentRequired",
    );
  });

  it("needs no consent to say nothing, and keeps nothing", async () => {
    expect(await saveFaith(userId, nothing, false)).toBe("saved");
    expect(db.profileFaith.deleteMany).toHaveBeenCalledWith({
      where: { userId },
    });
    expect(db.profile.upsert).not.toHaveBeenCalled();
  });
});

describe("withdrawing consent", () => {
  it("clears this person's faith answers and nothing else", async () => {
    await withdrawConsent(userId, "faith");
    expect(db.profileFaith.deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { userId },
    });
    expect(db.profileSeeking.deleteMany).not.toHaveBeenCalled();
  });

  it("clears who this person wants to meet and nothing else", async () => {
    await withdrawConsent(userId, "seeking");
    expect(db.profileSeeking.deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { userId },
    });
    expect(db.profileFaith.deleteMany).not.toHaveBeenCalled();
  });
});
