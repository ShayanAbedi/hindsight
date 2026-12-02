/** What one place in a month row shows. "none" is a place past the month's end. */
export type DayMark = "none" | "quiet" | "trade" | "worst";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A year as twelve rows of thirty-one places, for the landing page's calendar.
 * A worst market day is marked as one whether or not it had a trade.
 * Dates are YYYY-MM-DD.
 */
export function calendarMonths(year: number, traded: Iterable<string>, worst: Iterable<string>): DayMark[][] {
  const tradeDays = new Set(traded);
  const worstDays = new Set(worst);
  return Array.from({ length: 12 }, (_, month) => {
    const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return Array.from({ length: 31 }, (_, i): DayMark => {
      if (i >= days) return "none";
      const iso = `${year}-${pad(month + 1)}-${pad(i + 1)}`;
      return worstDays.has(iso) ? "worst" : tradeDays.has(iso) ? "trade" : "quiet";
    });
  });
}
