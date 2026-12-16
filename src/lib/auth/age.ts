export const MINIMUM_AGE = 18;

const DAY_MS = 24 * 60 * 60 * 1000;
const LAST_TIME_ZONE_OFFSET_MS = 12 * 60 * 60 * 1000;

/** Midnight UTC of a real `YYYY-MM-DD` date, or null if there is no such day. */
export function parseCalendarDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  // Some engines roll Feb 30 over to March instead of rejecting it.
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? date
    : null;
}

/** Midnight UTC of the date in the last time zone to reach it (UTC-12). */
function strictToday(now: Date): number {
  return (
    Math.floor((now.getTime() - LAST_TIME_ZONE_OFFSET_MS) / DAY_MS) * DAY_MS
  );
}

/**
 * Whether someone born on this calendar date (midnight UTC) is an adult everywhere on Earth.
 *
 * We don't know the person's time zone, so "today" is the date in the last zone
 * to reach it (UTC-12). Nobody gets in early; some wait up to about a day.
 */
export function isAdult(dateOfBirth: Date, now: Date = new Date()): boolean {
  const today = strictToday(now);

  // For Feb 29 births the 18th birthday never falls in a leap year, and
  // Date.UTC turns the missing day into Mar 1, the stricter choice.
  const adultFrom = Date.UTC(
    dateOfBirth.getUTCFullYear() + MINIMUM_AGE,
    dateOfBirth.getUTCMonth(),
    dateOfBirth.getUTCDate(),
  );

  // An invalid date gives NaN, which compares as false: not an adult.
  return adultFrom <= today;
}

/** Age in whole years. It counts birthdays the way `isAdult` does. */
export function getAge(dateOfBirth: Date, now: Date = new Date()): number {
  const today = new Date(strictToday(now));
  const years = today.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  const birthday = Date.UTC(
    today.getUTCFullYear(),
    dateOfBirth.getUTCMonth(),
    dateOfBirth.getUTCDate(),
  );
  return birthday <= today.getTime() ? years : years - 1;
}

/**
 * Dates of birth that could belong to someone in this age range. A day too wide
 * at each end, so `getAge` must still decide: this only narrows a database query.
 */
export function birthDatesAround(
  ageMin: number,
  ageMax: number,
  now: Date = new Date(),
): { gte: Date; lte: Date } {
  const yearsAgo = (years: number, extraDays: number) => {
    const date = new Date(strictToday(now) + extraDays * DAY_MS);
    date.setUTCFullYear(date.getUTCFullYear() - years);
    return date;
  };
  return { gte: yearsAgo(ageMax + 1, -1), lte: yearsAgo(ageMin, 1) };
}
