/**
 * Calendar-date helpers.
 *
 * A date of birth is a calendar date, not a moment in time, so it travels as a
 * `YYYY-MM-DD` string from the form to the database. Passing it through a
 * JavaScript `Date` would shift it by a day for anyone west of UTC.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** True for a real calendar date written as YYYY-MM-DD (so not 2019-02-30). */
export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** Today where the code runs: the user's time zone in the browser, UTC on the server. */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Reads a typed US date into YYYY-MM-DD, or null if it isn't one.
 * Accepts 4/9/2019, 04/09/2019, 04-09-2019 and 04092019. Two-digit years are
 * refused rather than guessed.
 */
export function parseUsDate(text: string): string | null {
  const cleaned = text.trim().replace(/[-.]/g, "/");
  const match =
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(cleaned) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(cleaned);
  if (!match) return null;
  const iso = `${match[3]}-${match[1]!.padStart(2, "0")}-${match[2]!.padStart(2, "0")}`;
  return isValidIsoDate(iso) ? iso : null;
}

/** 2019-04-09 becomes 04/09/2019. */
export function formatUsDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${month}/${day}/${year}`;
}

function dateParts(iso: string) {
  const [year, month, day] = iso.split("-").map(Number) as [number, number, number];
  return { year, month, day };
}

/** Completed months between a birth date and today (both YYYY-MM-DD). */
export function ageInMonths(dateOfBirth: string, today: string = todayIso()): number {
  const born = dateParts(dateOfBirth);
  const now = dateParts(today);
  let months = (now.year - born.year) * 12 + (now.month - born.month);
  if (now.day < born.day) months -= 1;
  return Math.max(0, months);
}

/** "7 yrs" or, under two years old, "18 mo" (months matter for toddlers). */
export function formatAge(dateOfBirth: string, today: string = todayIso()): string {
  const months = ageInMonths(dateOfBirth, today);
  if (months < 24) return `${months} mo`;
  const years = Math.floor(months / 12);
  return `${years} yrs`;
}

/** Whole days from a timestamp until now. Never negative. */
export function daysSince(isoTimestamp: string, now: Date = new Date()): number {
  const elapsed = now.getTime() - new Date(isoTimestamp).getTime();
  return Math.max(0, Math.floor(elapsed / MS_PER_DAY));
}
