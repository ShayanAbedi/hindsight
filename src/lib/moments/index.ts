import type { MarketMoment, MomentId } from "@/lib/contracts";

/**
 * SEAM (owned by the stats area). The one table of market facts the app
 * prints. Figures below come from news reports gathered on 2026-11-28 and are
 * NOT yet checked against a market data source, so every row is unverified.
 */
export const MOMENTS: Record<MomentId, MarketMoment> = {
  "mar-low": {
    id: "mar-low",
    date: "2026-03-30",
    endDate: "2026-03-31",
    title: "The March low",
    quizPrompt: "Late March: the market hit its low for the year, then bounced hard the next day.",
    fact: "The S&P 500 hit its 2026 low on Mar 30, then jumped about 3% the next day.",
    verified: false,
  },
  "spcx-listing": {
    id: "spcx-listing",
    date: "2026-06-12",
    title: "SPCX lists",
    quizPrompt: "June 12: SpaceX started trading.",
    fact: "SPCX listed at $135 and closed its first day at about $161.",
    verified: false,
  },
  "nov5-selloff": {
    id: "nov5-selloff",
    date: "2026-11-05",
    title: "The worst day of the year",
    quizPrompt: "November 5: the worst day of the year for stocks.",
    fact: "The S&P 500 fell about 4.4%, its worst day of 2026.",
    verified: false,
  },
  "ant-listing": {
    id: "ant-listing",
    date: "2026-11-19",
    title: "ANT lists",
    quizPrompt: "November 19: Anthropic started trading.",
    fact: "ANT listed at $83, opened at $111.50 and closed its first day at $97.17.",
    verified: false,
  },
  "nov23-rebound": {
    id: "nov23-rebound",
    date: "2026-11-23",
    title: "The best day of the year",
    quizPrompt: "November 23: the biggest one-day rebound of the year.",
    fact: "The S&P 500 rose about 4.7% and NVDA about 31%.",
    verified: false,
  },
  "correction-window": {
    id: "correction-window",
    date: "2026-10-06",
    endDate: "2026-11-20",
    title: "The autumn correction",
    quizPrompt: "",
    fact: "The market fell about 12% from Oct 6 to Nov 20.",
    verified: false,
  },
};
