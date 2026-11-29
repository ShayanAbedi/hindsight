/**
 * The S&P 500's worst daily moves of 2026, from daily closes.
 *
 * Source: Yahoo Finance daily bars for ^GSPC
 * (query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?interval=1d), read on
 * 2026-11-29. All 228 sessions from Jan 2 to Nov 27 were ranked by close
 * against the previous session's close (Jan 2 against the Dec 31, 2025
 * close). Ten are kept, not five, so a worse day in December can be added
 * and push one out without losing the next in line. Each row keeps both
 * closes so `worstDays.test.ts` recomputes the move from them.
 *
 * Update `WORST_DAYS_AS_OF` and the rows after each new session that could
 * enter the list; until then the slide's "worst days of the year" means
 * "through WORST_DAYS_AS_OF".
 */
export const WORST_DAYS_SOURCE =
  "Yahoo Finance daily bars for ^GSPC (query1.finance.yahoo.com/v8/finance/chart), read 2026-11-29";

/** Last session the ranking covers. */
export const WORST_DAYS_AS_OF = "2026-11-27";

export interface WorstDay {
  /** New York trading day, YYYY-MM-DD. */
  date: string;
  /** The session the move is measured from. */
  prevDate: string;
  prevClose: number;
  close: number;
}

/** Worst first. Moves: -4.36, -3.70, -2.64, -2.06, -2.02, -1.92, -1.82, -1.74, -1.67, -1.62 percent. */
export const WORST_DAYS: readonly WorstDay[] = [
  { date: "2026-11-05", prevDate: "2026-11-04", prevClose: 7688.62, close: 7353.73 },
  { date: "2026-11-20", prevDate: "2026-11-19", prevClose: 7175.83, close: 6910.39 },
  { date: "2026-06-05", prevDate: "2026-06-04", prevClose: 7584.31, close: 7383.74 },
  // Measured from Jan 16: Jan 19 was a market holiday.
  { date: "2026-01-20", prevDate: "2026-01-16", prevClose: 6940.01, close: 6796.86 },
  { date: "2026-11-19", prevDate: "2026-11-18", prevClose: 7323.63, close: 7175.83 },
  { date: "2026-11-16", prevDate: "2026-11-13", prevClose: 7561.67, close: 7416.59 },
  { date: "2026-10-30", prevDate: "2026-10-29", prevClose: 7720.39, close: 7580.07 },
  { date: "2026-03-26", prevDate: "2026-03-25", prevClose: 6591.9, close: 6477.16 },
  { date: "2026-03-27", prevDate: "2026-03-26", prevClose: 6477.16, close: 6368.85 },
  { date: "2026-06-10", prevDate: "2026-06-09", prevClose: 7386.65, close: 7266.99 },
];

/** The day's move in percent. */
export function worstDayMove(day: WorstDay): number {
  return (day.close / day.prevClose - 1) * 100;
}

/**
 * NYSE full-day closures in 2026. The ones up to Nov 27 match the weekdays
 * missing from the same Yahoo series; Dec 25 is from the exchange's
 * published schedule.
 */
export const MARKET_HOLIDAYS_2026: ReadonlySet<string> = new Set([
  "2026-01-01",
  "2026-01-19",
  "2026-02-16",
  "2026-04-03",
  "2026-05-25",
  "2026-06-19",
  "2026-07-03",
  "2026-09-07",
  "2026-11-26",
  "2026-12-25",
]);
