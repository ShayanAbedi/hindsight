const DAY_MS = 86_400_000;

const NEW_YORK = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The trade day of a transaction timestamp: its New York calendar date. A
 * timestamp of exactly midnight UTC is a date-only value from the brokerage
 * and is used as is. Returns null for an unparseable value.
 */
export function tradeDay(iso: string): string | null {
  if (DATE_ONLY.test(iso)) return iso;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  if (ms % DAY_MS === 0) return new Date(ms).toISOString().slice(0, 10);
  let y = "";
  let m = "";
  let d = "";
  for (const part of NEW_YORK.formatToParts(ms)) {
    if (part.type === "year") y = part.value;
    else if (part.type === "month") m = part.value;
    else if (part.type === "day") d = part.value;
  }
  return `${y}-${m}-${d}`;
}

const NEW_YORK_HOUR = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", hourCycle: "h23" });

/** The New York hour (0-23) of a timestamp; null for a date-only value or an unparseable one. */
export function newYorkHour(iso: string): number | null {
  if (DATE_ONLY.test(iso)) return null;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms) || ms % DAY_MS === 0) return null;
  const hour = NEW_YORK_HOUR.formatToParts(ms).find((p) => p.type === "hour")?.value;
  return hour == null ? null : Number(hour) % 24;
}

/** Days since the epoch for a YYYY-MM-DD date. */
export function dayNumber(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

export function fromDayNumber(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/** Calendar days from `a` to `b` (positive when `b` is later). */
export function daysBetween(a: string, b: string): number {
  return dayNumber(b) - dayNumber(a);
}

export function addDays(date: string, days: number): string {
  return fromDayNumber(dayNumber(date) + days);
}

/** 0 = January. */
export function monthIndex(date: string): number {
  return Number(date.slice(5, 7)) - 1;
}

export function dayOfMonth(date: string): number {
  return Number(date.slice(8, 10));
}

/** The Monday of the date's calendar week, as a day number. */
export function weekStart(date: string): number {
  const n = dayNumber(date);
  // 1970-01-01 was a Thursday: (n + 3) % 7 is 0 on Mondays.
  return n - ((n + 3) % 7);
}

/** Weekdays (Mon-Fri) between two dates inclusive; 0 when `to` is before `from`. */
export function weekdaysBetween(from: string, to: string): number {
  let count = 0;
  for (let n = dayNumber(from), end = dayNumber(to); n <= end; n++) {
    const wd = (n + 4) % 7; // 0 = Sunday
    if (wd !== 0 && wd !== 6) count++;
  }
  return count;
}

export function maxDate(a: string, b: string): string {
  return a > b ? a : b;
}

export function minDate(a: string, b: string): string {
  return a < b ? a : b;
}

/** 0 = Monday ... 6 = Sunday. */
export function weekdayIndex(date: string): number {
  return (dayNumber(date) + 3) % 7;
}

/** A New York market session: a weekday that is not an exchange holiday. */
export function isMarketDay(date: string, holidays: ReadonlySet<string>): boolean {
  return weekdayIndex(date) < 5 && !holidays.has(date);
}
