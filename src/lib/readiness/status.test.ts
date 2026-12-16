import { describe, expect, it } from "vitest";
import { getReadiness } from "./status";
import { passingAnswers } from "./test-answers";

const passedOn = (date: string) => ({
  ...passingAnswers,
  answeredAt: new Date(date),
});
const failedOn = (date: string) => ({
  ...passedOn(date),
  currentStatus: "SEPARATED" as const,
});

it("asks people who haven't answered", () => {
  expect(getReadiness(null)).toEqual({ status: "unanswered" });
});

describe("retaking after 30 days", () => {
  const saved = failedOn("2026-01-01T10:00:00.000Z");
  const retakeAt = new Date("2026-01-31T10:00:00.000Z");

  it.each(["2026-01-01T10:00:00.000Z", "2026-01-31T09:59:59.999Z"])(
    "still waits at %s",
    (now) => {
      expect(getReadiness(saved, new Date(now))).toEqual({
        status: "waiting",
        failures: ["separated"],
        retakeAt,
      });
    },
  );

  it("opens at exactly 30 days", () => {
    expect(getReadiness(saved, retakeAt)).toEqual({
      status: "mayRetake",
      failures: ["separated"],
    });
  });

  it("never turns a failure into a pass, however long ago", () => {
    expect(getReadiness(saved, new Date("2030-01-01")).status).toBe(
      "mayRetake",
    );
  });
});

describe("reconfirming after 12 months", () => {
  it.each([
    ["2026-03-10T10:00:00.000Z", "2026-03-10T10:00:00.000Z", "ready"],
    ["2026-03-10T10:00:00.000Z", "2027-03-10T09:59:59.999Z", "ready"],
    ["2026-03-10T10:00:00.000Z", "2027-03-10T10:00:00.000Z", "reconfirm"],
    // There is no Feb 29 a year later.
    ["2028-02-29T10:00:00.000Z", "2029-03-01T09:59:59.999Z", "ready"],
    ["2028-02-29T10:00:00.000Z", "2029-03-01T10:00:00.000Z", "reconfirm"],
  ])("answered %s, seen %s: %s", (answered, now, status) => {
    expect(getReadiness(passedOn(answered), new Date(now))).toEqual({ status });
  });
});
