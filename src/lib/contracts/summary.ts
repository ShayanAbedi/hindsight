import type { InstrumentKind, QuizChoice, RECAP_YEAR } from "./input";

/**
 * The Recap Summary: aggregates only, never raw transactions. It is what the
 * server stores for 7 days, what the player renders, and what the Share Card
 * is projected from. Fields marked PRIVATE are dollar amounts: shown to the
 * person in their own recap, never on a Share Card unless they opt in, and
 * never sent to the roast model.
 */

export const SLIDE_ORDER = [
  "opener",
  "holdings",
  "etf-lookthrough",
  "allocation",
  "trade-count",
  "year-picture",
  "top-tickers",
  "couldnt-quit",
  "biggest-buy",
  "options",
  "nov5",
  "nov23",
  "listings",
  "autopilot",
  "held-through",
  "dividends",
  "fees",
  "finale",
] as const;

export type SlideId = (typeof SLIDE_ORDER)[number];

export const ARCHETYPE_ORDER = [
  "theta-gang",
  "lotto-desk",
  "ipo-tourist",
  "knife-catcher",
  "human-algo",
  "scalper",
  "dca-bot",
  "full-port",
  "human-etf",
  "dividend-aristocrat",
  "dry-powder",
  "new-listing",
  "diamond-hands",
  "retail-flow",
] as const;

export type ArchetypeId = (typeof ARCHETYPE_ORDER)[number];

/** Base display names. "full-port" is shown as `Full Port: ${ticker}`. */
export const ARCHETYPE_NAMES: Record<ArchetypeId, string> = {
  "theta-gang": "Theta Gang",
  "lotto-desk": "The Lotto Desk",
  "ipo-tourist": "The IPO Tourist",
  "knife-catcher": "The Knife Catcher",
  "human-algo": "The Human Algo",
  scalper: "The Scalper",
  "full-port": "Full Port",
  "human-etf": "The Human ETF",
  "dca-bot": "The DCA Bot",
  "dividend-aristocrat": "Dividend Aristocrat",
  "dry-powder": "Dry Powder",
  "new-listing": "The New Listing",
  "diamond-hands": "Diamond Hands",
  "retail-flow": "Retail Flow",
};

export interface Coverage {
  /** First day the data covers within the year, YYYY-MM-DD. */
  start: string;
  /** Last day the data covers, YYYY-MM-DD. */
  end: string;
  /** True when history reaches back before Jan 1 of the year. */
  fullYear: boolean;
  /** True when coverage is under six months: copy says "since <start>" and the card carries a stamp. */
  showSince: boolean;
}

export interface QuizReceipt {
  said: QuizChoice;
  /** Whether what they said matches what the data shows. */
  matches: boolean;
}

export interface HoldingsSection {
  positions: number;
  /** Up to five, largest first. Weights are percent of total holdings value incl. cash. */
  top: { symbol: string; kind: InstrumentKind; weightPct: number }[];
  biggest: { symbol: string; weightPct: number } | null;
  cashPct: number | null;
  /**
   * Positions in a currency other than the summary's `currency` (or priced in
   * crypto): counted in `positions`, left out of `top`, `biggest` and every
   * weight. Absent or 0 when there are none; copy can then say "of your USD holdings".
   */
  otherCurrencyPositions?: number;
}

export interface AllocationSection {
  slices: { kind: InstrumentKind | "cash"; weightPct: number }[];
}

export interface TradeCountSection {
  trades: number;
  buys: number;
  sells: number;
  tickers: number;
  /** Trades outside the dominant currency: counted in `trades`, left out of dollar sums. */
  otherCurrencyTrades: number;
}

export interface YearPictureSection {
  /** One entry per New York calendar day with at least one trade. */
  days: { date: string; trades: number }[];
  /** Index 0 = January. Months outside coverage are 0. */
  monthlyTrades: number[];
  busiestMonth: { month: number; trades: number };
  busiestDay: { date: string; trades: number };
  tradingDays: number;
}

export interface CouldntQuitSection {
  /** Ticker with the most buy-then-sell round trips. */
  symbol: string;
  roundTrips: number;
  /** Shortest gap between a buy and a later sell of the same ticker; 0 = same day. */
  fastestFlip: { symbol: string; days: number } | null;
}

export interface BiggestBuySection {
  symbol: string;
  date: string;
  /** PRIVATE */
  amount: number;
  currency: string;
}

export interface OptionsSection {
  trades: number;
  callsPct: number;
  putsPct: number;
  soldToOpenPct: number;
  /** Contracts opened that expired within the same calendar week. */
  sameWeekExpiries: number;
  topUnderlying: string | null;
}

export interface BigDaySection {
  action: "bought" | "sold" | "both" | "nothing";
  buys: number;
  sells: number;
  /** Up to three tickers traded that day. */
  tickers: string[];
  quiz: QuizReceipt | null;
}

export interface ListingMoment {
  symbol: "SPCX" | "ANT";
  tradedOnListingDay: boolean;
  firstTradeDate: string | null;
  firstAction: "bought" | "sold" | null;
  trades: number;
  holdsNow: boolean;
  quiz: QuizReceipt | null;
}

export interface AutopilotSection {
  symbol: string;
  buys: number;
  cadence: "weekly" | "biweekly" | "monthly";
  typicalDayOfMonth: number | null;
}

export interface HeldThroughSection {
  /** Sells between Oct 6 and Nov 20. The slide is only listed when this is 0. */
  sells: number;
  positionsHeld: number;
}

export interface DividendsSection {
  payments: number;
  payers: number;
  topPayer: string | null;
  /** Calendar months with at least one payment. */
  months: number;
  /** Average days between payments over the covered period. */
  everyNDays: number | null;
  reinvestments: number;
  /** PRIVATE */
  total: number;
  currency: string | null;
}

export interface FeesSection {
  count: number;
  /** PRIVATE. A floor: brokerages sometimes report missing fees as zero, so copy says "at least". */
  total: number;
  currency: string | null;
}

export interface Archetype {
  id: ArchetypeId;
  /** Display name, ticker already applied for "full-port". */
  name: string;
  ticker: string | null;
}

export interface Roast {
  text: string;
  source: "model" | "template";
}

export interface RecapSummary {
  version: 1;
  year: typeof RECAP_YEAR;
  generatedAt: string;
  /** "holdings" when there are no 2026 trades to talk about. */
  mode: "trades" | "holdings";
  /** "history-pending": built before the brokerage's first sync finished; the recap offers a rebuild. */
  status: "complete" | "history-pending";
  coverage: Coverage;
  /** Dominant currency for every dollar figure; null when there are none. */
  currency: string | null;
  /** The slides that apply to this person, in `SLIDE_ORDER` order. Always starts with "opener" and ends with "finale". */
  slides: SlideId[];

  opener: {
    variant: "standard" | "rookie";
    /** Rookie only: the first tracked market moment after they started. */
    firstMomentAfterStart: "nov5-selloff" | "ant-listing" | "nov23-rebound" | null;
  };
  holdings: HoldingsSection | null;
  /** Single broad ETF holders: "one ticker, about N companies". */
  lookthrough: { symbol: string; companies: number } | null;
  allocation: AllocationSection | null;
  tradeCount: TradeCountSection | null;
  yearPicture: YearPictureSection | null;
  /** Up to five, most-traded first. */
  topTickers: { symbol: string; trades: number; sharePct: number }[] | null;
  couldntQuit: CouldntQuitSection | null;
  biggestBuy: BiggestBuySection | null;
  options: OptionsSection | null;
  nov5: BigDaySection | null;
  nov23: BigDaySection | null;
  listings: ListingMoment[] | null;
  autopilot: AutopilotSection | null;
  heldThrough: HeldThroughSection | null;
  dividends: DividendsSection | null;
  fees: FeesSection | null;

  archetype: Archetype;
  roast: Roast;

  notices: {
    paperAccountsExcluded: number;
    accountsWithoutHistory: number;
  };
}

/** What the stats engine returns; the build job adds the roast. */
export type RecapStats = Omit<RecapSummary, "roast">;

/** Which summary field each slide needs. "opener" and "finale" always apply. */
export const SLIDE_SECTION: Record<SlideId, keyof RecapSummary | null> = {
  opener: null,
  holdings: "holdings",
  "etf-lookthrough": "lookthrough",
  allocation: "allocation",
  "trade-count": "tradeCount",
  "year-picture": "yearPicture",
  "top-tickers": "topTickers",
  "couldnt-quit": "couldntQuit",
  "biggest-buy": "biggestBuy",
  options: "options",
  nov5: "nov5",
  nov23: "nov23",
  listings: "listings",
  autopilot: "autopilot",
  "held-through": "heldThrough",
  dividends: "dividends",
  fees: "fees",
  finale: null,
};

/** Returns a list of problems; empty means the summary is internally consistent. */
export function validateSummary(summary: RecapStats | RecapSummary): string[] {
  const problems: string[] = [];
  const { slides } = summary;
  if (slides[0] !== "opener") problems.push('slides must start with "opener"');
  if (slides[slides.length - 1] !== "finale") problems.push('slides must end with "finale"');
  let last = -1;
  for (const id of slides) {
    const index = SLIDE_ORDER.indexOf(id);
    if (index === -1) problems.push(`unknown slide "${id}"`);
    if (index <= last) problems.push(`slide "${id}" is out of order or repeated`);
    last = index;
    const section = SLIDE_SECTION[id];
    if (section && summary[section as keyof typeof summary] == null) {
      problems.push(`slide "${id}" is listed but "${section}" is null`);
    }
  }
  if (summary.mode === "holdings" && summary.tradeCount) {
    problems.push("holdings mode must not carry tradeCount");
  }
  if (slides.includes("held-through") && summary.heldThrough && summary.heldThrough.sells !== 0) {
    problems.push('"held-through" is listed but there were sells in the window');
  }
  if (summary.archetype.id === "full-port" && !summary.archetype.ticker) {
    problems.push('"full-port" needs a ticker');
  }
  return problems;
}
