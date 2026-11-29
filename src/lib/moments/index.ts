import type { MarketMoment, MomentId } from "@/lib/contracts";

export { BROAD_ETFS, lookupBroadEtf, type BroadEtf } from "./etfs";

/**
 * SEAM (owned by the stats area). The one table of market facts the app
 * prints. Each fact was checked on 2026-11-28 against daily bars from Yahoo
 * Finance; the values seen are in `./evidence.ts` and `moments.test.ts`
 * recomputes every figure from them. Offering prices (SPCX at $135, ANT at
 * $83) are not in daily bars, so they were dropped from the facts.
 */
export const MOMENTS: Record<MomentId, MarketMoment> = {
  // ^GSPC close Mar 30 6343.72 = lowest close of 2026; Mar 31 close 6528.52 = +2.91%.
  "mar-low": {
    id: "mar-low",
    date: "2026-03-30",
    endDate: "2026-03-31",
    title: "The March low",
    quizPrompt: "Late March: the market hit its low for the year, then bounced hard the next day.",
    fact: "The S&P 500 hit its 2026 low on Mar 30, then jumped about 3% the next day.",
    verified: true,
  },
  // SPCX first session Jun 12: open 150.00, close 160.95. Was "listed at $135"; offering price not verifiable from daily bars.
  "spcx-listing": {
    id: "spcx-listing",
    date: "2026-06-12",
    title: "SPCX lists",
    quizPrompt: "June 12: SpaceX started trading.",
    fact: "SPCX opened its first day at $150 and closed at about $161.",
    verified: true,
  },
  // ^GSPC Nov 4 close 7688.62 -> Nov 5 close 7353.73 = -4.36%, the worst day of 2026.
  "nov5-selloff": {
    id: "nov5-selloff",
    date: "2026-11-05",
    title: "The worst day of the year",
    quizPrompt: "November 5: the worst day of the year for stocks.",
    fact: "The S&P 500 fell about 4.4%, its worst day of 2026.",
    verified: true,
  },
  // ANT first session Nov 19: open 111.50, close 97.17. Was "listed at $83"; offering price not verifiable from daily bars.
  "ant-listing": {
    id: "ant-listing",
    date: "2026-11-19",
    title: "ANT lists",
    quizPrompt: "November 19: Anthropic started trading.",
    fact: "ANT opened its first day at $111.50 and closed at $97.17.",
    verified: true,
  },
  // ^GSPC Nov 20 close 6910.39 -> Nov 23 close 7237.17 = +4.73%, the best day of 2026.
  // NVDA Nov 20 close 125.53 -> Nov 23 close 165.05 = +31.48%.
  "nov23-rebound": {
    id: "nov23-rebound",
    date: "2026-11-23",
    title: "The best day of the year",
    quizPrompt: "November 23: the biggest one-day rebound of the year.",
    fact: "The S&P 500 rose about 4.7% and NVDA about 31%.",
    verified: true,
  },
  // ^GSPC Oct 6 close 7818.93 (highest close of 2026) -> Nov 20 close 6910.39 = -11.62%.
  "correction-window": {
    id: "correction-window",
    date: "2026-10-06",
    endDate: "2026-11-20",
    title: "The autumn correction",
    quizPrompt: "",
    fact: "The S&P 500 fell about 12% from Oct 6 to Nov 20.",
    verified: true,
  },
};

/** A moment's fact, or null when it is not verified (slides then fall back to the date alone). */
export function momentFact(id: MomentId): string | null {
  const m = MOMENTS[id];
  return m.verified ? m.fact : null;
}

export { MARKET_HOLIDAYS_2026, WORST_DAYS, WORST_DAYS_AS_OF, WORST_DAYS_SOURCE, worstDayMove, type WorstDay } from "./worstDays";
