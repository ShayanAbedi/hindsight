/**
 * Daily bars behind every verified fact in `MOMENTS`, as read on 2026-11-28
 * from Yahoo Finance's chart endpoint
 * (https://query1.finance.yahoo.com/v8/finance/chart/<symbol>?interval=1d),
 * symbols ^GSPC (S&P 500 index level), NVDA, SPCX and ANT. Dates are New York
 * trading days. Rounded to cents. `moments.test.ts` recomputes each fact's
 * figures from these values, so a fact cannot drift from its evidence.
 */
export const EVIDENCE_SOURCE =
  "Yahoo Finance daily bars (query1.finance.yahoo.com/v8/finance/chart), read 2026-11-28";

export interface DailyBar {
  date: string;
  open: number;
  close: number;
}

/** S&P 500 index (^GSPC) closes around each moment. */
export const SPX: Record<string, DailyBar> = {
  "2026-03-27": { date: "2026-03-27", open: 6453.89, close: 6368.85 },
  // Lowest close of 2026 to date (scanned all 231 sessions Jan 2 - Nov 27).
  "2026-03-30": { date: "2026-03-30", open: 6403.37, close: 6343.72 },
  "2026-03-31": { date: "2026-03-31", open: 6395.88, close: 6528.52 },
  "2026-10-05": { date: "2026-10-05", open: 7730.86, close: 7773.95 },
  // Highest close of 2026 to date.
  "2026-10-06": { date: "2026-10-06", open: 7805.96, close: 7818.93 },
  "2026-11-04": { date: "2026-11-04", open: 7635.81, close: 7688.62 },
  // Largest one-day fall of 2026 (-4.36%); next worst was Nov 20 (-3.70%).
  "2026-11-05": { date: "2026-11-05", open: 7678.72, close: 7353.73 },
  "2026-11-20": { date: "2026-11-20", open: 7150.39, close: 6910.39 },
  // Largest one-day rise of 2026 (+4.73%); next best was Mar 31 (+2.91%).
  "2026-11-23": { date: "2026-11-23", open: 7227.41, close: 7237.17 },
};

export const NVDA: Record<string, DailyBar> = {
  "2026-11-20": { date: "2026-11-20", open: 143.52, close: 125.53 },
  "2026-11-23": { date: "2026-11-23", open: 167.04, close: 165.05 },
};

/** SPCX's first session (Yahoo `firstTradeDate` is 2026-06-12). */
export const SPCX_FIRST_DAY: DailyBar = { date: "2026-06-12", open: 150.0, close: 160.95 };

/** ANT's first session (Yahoo `firstTradeDate` is 2026-11-19). */
export const ANT_FIRST_DAY: DailyBar = { date: "2026-11-19", open: 111.5, close: 97.17 };

/** Percent change between two closes. */
export function pctChange(from: number, to: number): number {
  return (to / from - 1) * 100;
}
