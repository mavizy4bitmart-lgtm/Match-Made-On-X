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
      saveFaith(
        userId,
        { ...nothing, faith: "HINDU" },
        { toStore: consented, toDisplay: false },
      ),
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
    // Agreeing to show a faith isn't agreeing to store it.
    const consented = { toStore: false, toDisplay: true };
    expect(await saveFaith(userId, { ...nothing, ...answer }, consented)).toBe(
      "consentRequired",
    );
  });

  it("needs no consent to say nothing, and keeps nothing", async () => {
    const consented = { toStore: false, toDisplay: false };
    expect(await saveFaith(userId, nothing, consented)).toBe("saved");
    expect(db.profileFaith.deleteMany).toHaveBeenCalledWith({
      where: { userId },
    });
    expect(db.profile.upsert).not.toHaveBeenCalled();
  });
});

describe("showing faith to others", () => {
  const savedRow = () => db.profileFaith.updateMany.mock.calls[0][0].data;
  const hidden = { displayConsentedAt: null, displayConsentVersion: null };
  const hindu: FaithAnswers = { ...nothing, faith: "HINDU" };

  beforeEach(() => {
    db.profileFaith.updateMany.mockResolvedValue({ count: 1 });
  });

  it("records when they agreed, and to which wording", async () => {
    await saveFaith(userId, hindu, { toStore: false, toDisplay: true });
    expect(savedRow()).toMatchObject({
      displayConsentedAt: expect.any(Date),
      displayConsentVersion: CONSENT_VERSIONS.faithDisplay,
    });
  });

  it("stops when the box is left empty", async () => {
    await saveFaith(userId, hindu, { toStore: false, toDisplay: false });
    expect(savedRow()).toMatchObject(hidden);
  });

  it("means nothing without a faith to show", async () => {
    const answers: FaithAnswers = { ...nothing, importance: "VERY" };
    await saveFaith(userId, answers, { toStore: false, toDisplay: true });
    expect(savedRow()).toMatchObject(hidden);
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
