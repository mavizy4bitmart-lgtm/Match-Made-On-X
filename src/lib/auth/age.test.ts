import { describe, expect, it } from "vitest";
import { isAdult, parseCalendarDate } from "@/lib/auth/age";

function born(value: string): Date {
  const date = parseCalendarDate(value);
  if (!date) throw new Error(`Not a date: ${value}`);
  return date;
}

// Noon UTC is when every time zone has reached this date.
const on = (date: string) => new Date(`${date}T12:00:00Z`);

describe("isAdult", () => {
  it("accepts someone whose 18th birthday is today", () => {
    expect(isAdult(born("2008-06-15"), on("2026-06-15"))).toBe(true);
  });

  it("rejects someone whose 18th birthday is tomorrow", () => {
    expect(isAdult(born("2008-06-16"), on("2026-06-15"))).toBe(false);
  });

  it("accepts someone whose 18th birthday was yesterday", () => {
    expect(isAdult(born("2008-06-14"), on("2026-06-15"))).toBe(true);
  });

  it("handles a birthday across the new year", () => {
    expect(isAdult(born("2009-01-01"), on("2026-12-31"))).toBe(false);
    expect(isAdult(born("2009-01-01"), on("2027-01-01"))).toBe(true);
  });

  it("treats someone born on Feb 29 as 18 from Mar 1, not Feb 28", () => {
    expect(isAdult(born("2008-02-29"), on("2026-02-28"))).toBe(false);
    expect(isAdult(born("2008-02-29"), on("2026-03-01"))).toBe(true);
  });

  it("waits until the birthday has begun in every time zone", () => {
    const birthday = born("2008-06-15");

    expect(isAdult(birthday, new Date("2026-06-15T00:00:00Z"))).toBe(false);
    expect(isAdult(birthday, new Date("2026-06-15T11:59:59.999Z"))).toBe(false);
    expect(isAdult(birthday, new Date("2026-06-15T12:00:00Z"))).toBe(true);
  });

  it("rejects future and invalid dates", () => {
    expect(isAdult(born("2030-01-01"), on("2026-06-15"))).toBe(false);
    expect(isAdult(new Date(Number.NaN), on("2026-06-15"))).toBe(false);
  });
});

describe("parseCalendarDate", () => {
  it("accepts real dates, including Feb 29 in a leap year", () => {
    expect(parseCalendarDate("2008-02-29")?.toISOString()).toBe(
      "2008-02-29T00:00:00.000Z",
    );
  });

  it.each(["2007-02-29", "2008-02-30", "2008-13-01", "2008-1-1", "", "soon"])(
    "rejects %j",
    (value) => {
      expect(parseCalendarDate(value)).toBeNull();
    },
  );
});
