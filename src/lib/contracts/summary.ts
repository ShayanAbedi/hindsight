import type { InstrumentKind, QuizChoice, RECAP_YEAR } from "./input";

/**
 * The Recap Summary: aggregates only, never raw transactions. It is what the
 * server stores for 7 days, what the player renders, and what the Share Card
 * is projected from. Fields marked PRIVATE are dollar amounts: shown to the
 * person in their own recap, never on a Share Card unless they opt in, and
 * never sent to the roast model.
 */

/** The story, in order. A recap lists the slides that apply to the person. */
export const SLIDE_ORDER = [
  "opener", // asks for a guess when there are trades to guess
  "holdings", // fills INCOME (and LOYALTY and RANGE for a holdings recap)
  "etf-lookthrough",
  "allocation",
  "trade-count", // fills ACTIVITY; shows the calendar and streaks
  "ticker-race", // fills RANGE
  "top-ticker", // fills LOYALTY
  "holding-time", // fills PATIENCE
  "options",
  "worst-days", // fills NERVE
  "listings",
  "held-through",
  "clock",
  "halves",
  "awards",
  "trader-age",
  "finale", // the finished Trader Card, the archetype and the roast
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

/** For one moment: whether each possible quiz answer matches what the data shows. */
export type QuizKey = Record<QuizChoice, boolean>;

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
  /** Market sessions inside coverage (weekdays that are not exchange holidays), for "one every N market days". */
  marketDays?: number;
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
  /** Which quiz answers the data bears out. Null or absent when no receipt can be given. With it, a receipt can be stamped for an answer given after the build. */
  quizKey?: QuizKey | null;
}

export interface ListingMoment {
  symbol: "SPCX" | "ANT";
  tradedOnListingDay: boolean;
  firstTradeDate: string | null;
  firstAction: "bought" | "sold" | null;
  trades: number;
  holdsNow: boolean;
  quiz: QuizReceipt | null;
  /** Which quiz answers the data bears out. Null or absent when no receipt can be given. With it, a receipt can be stamped for an answer given after the build. */
  quizKey?: QuizKey | null;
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

/* ---------- The Trader Card and the new story ---------- */

/** The six lines of the Trader Card, in the order they are printed. */
export const SCORE_IDS = ["activity", "nerve", "patience", "loyalty", "range", "income"] as const;
export type ScoreId = (typeof SCORE_IDS)[number];

export const SCORE_NAMES: Record<ScoreId, string> = {
  activity: "Activity",
  nerve: "Nerve",
  patience: "Patience",
  loyalty: "Loyalty",
  range: "Range",
  income: "Income",
};

export interface CardLine {
  id: ScoreId;
  /** 0 to 99, on a fixed scale that does not depend on other people. */
  score: number;
  /** The fact behind the score, such as "150 trades on 91 days". Never a dollar amount. */
  note: string;
  /** The slide that explains this line and fills it in. A line whose slide is not in `slides` is filled at the finale. */
  slide: SlideId;
}

/** The thing the story builds: six scored lines, filled in one at a time. */
export interface TraderCard {
  /** All six, in `SCORE_IDS` order. */
  lines: CardLine[];
}

/** Asked on the opener, answered on the trade-count slide. */
export interface GuessSection {
  /** Three choices for "how many trades did you make?", ascending. */
  options: [number, number, number];
  /** Index of the true count in `options`. */
  answerIndex: 0 | 1 | 2;
}

export interface StreaksSection {
  /** Most market days in a row with at least one trade. */
  longestRun: { days: number; start: string; end: string } | null;
  /** Longest stretch of calendar days with no trade, inside coverage. */
  longestSilence: { days: number; start: string; end: string } | null;
}

export interface TickerRaceSection {
  /** Up to five tickers, in their final order, the winner first. */
  symbols: string[];
  /** Twelve entries, January first: cumulative trades for each ticker in `symbols` at the end of that month. */
  cumulative: number[][];
}

export interface TopTickerSection {
  symbol: string;
  trades: number;
  sharePct: number;
  buys: number;
  sells: number;
  firstTrade: string;
  lastTrade: string;
  roundTrips: number;
  /** Longest stretch of days without touching it; null with a single trade. */
  longestGapDays: number | null;
}

export interface HoldingTimeSection {
  /** Median days between a buy and the sell that closed it; null with no closed round trip. */
  typicalHoldDays: number | null;
  closedRoundTrips: number;
  fastestExit: { symbol: string; days: number } | null;
  longestHold: { symbol: string; days: number } | null;
  /** Share of this year's buys that have not been sold since, 0 to 100. */
  stillHeldPct: number;
}

export interface WorstDaysSection {
  /** The year's five worst days for the S&P 500, worst first. */
  days: {
    date: string;
    /** That day's move in percent, negative, one decimal. */
    movePct: number;
    /** "no-data" when the day falls outside coverage or history is incomplete. */
    action: "bought" | "sold" | "both" | "nothing" | "no-data";
  }[];
  bought: number;
  sold: number;
  satOut: number;
  /** Last session the worst-days ranking covers; copy can say "through <date>" when it is before coverage ends. */
  asOf?: string;
  /** The quiz asked about Nov 5; present when they answered it and that day is known. */
  quiz: QuizReceipt | null;
  /** Which quiz answers the data bears out. Null or absent when no receipt can be given. With it, a receipt can be stamped for an answer given after the build. */
  quizKey?: QuizKey | null;
}

export interface ClockSection {
  /** Trades per weekday, Monday first, five entries. */
  weekdays: number[];
  /** 0 = Monday. */
  busiestWeekday: number;
  /** Trades per New York hour, 24 entries; null when the brokerage gives dates without times. */
  hours: number[] | null;
  busiestHour: number | null;
}

export interface HalfYear {
  trades: number;
  tradeDays: number;
  tickers: number;
}

export interface HalvesSection {
  first: HalfYear;
  second: HalfYear;
  /** Tickers traded for the first time in the second half. */
  newInSecond: number;
}

/** A small prize from the person's own year, never a comparison with anyone else. */
export interface Award {
  id: string;
  title: string;
  detail: string;
}

export interface TraderAgeSection {
  /** A playful number, 18 to 80, derived from how they trade. */
  age: number;
  /** Two or three short reasons, such as "typical hold of 11 days". */
  basis: string[];
}

/** Below this many recaps nobody is ranked; the card shows its number instead. */
export const RANK_MIN_RECAPS = 50;
export const RANK_BANDS = [1, 5, 10, 25, 50] as const;

/** Where this recap stands among all recaps so far. Set by the build job, never by the stats engine. */
export interface RecapRank {
  /** This recap's number in order of arrival, starting at 1. */
  number: number;
  /** How many recaps existed when this was measured. */
  of: number;
  /** The score they rank best on. Null below `RANK_MIN_RECAPS`, and when their best is outside the top half. */
  standout: { score: ScoreId; topPct: (typeof RANK_BANDS)[number] } | null;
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

  /* The new story. Each is null until the stats engine fills it, and when it does not apply. */
  guess: GuessSection | null;
  streaks: StreaksSection | null;
  tickerRace: TickerRaceSection | null;
  topTicker: TopTickerSection | null;
  holdingTime: HoldingTimeSection | null;
  worstDays: WorstDaysSection | null;
  clock: ClockSection | null;
  halves: HalvesSection | null;
  /** One to three. */
  awards: Award[] | null;
  traderAge: TraderAgeSection | null;
  card: TraderCard | null;
  rank: RecapRank | null;

  archetype: Archetype;
  roast: Roast;

  /** True for a paper recap: the grant had no real account, so this is built from its paper accounts. Never ranked. */
  paperRecap?: boolean;

  notices: {
    paperAccountsExcluded: number;
    accountsWithoutHistory: number;
  };
}

/** What the stats engine returns; the build job adds the roast and the rank. */
export type RecapStats = Omit<RecapSummary, "roast" | "rank">;

/** Which summary field each slide needs. "opener" and "finale" always apply. */
export const SLIDE_SECTION: Record<SlideId, keyof RecapSummary | null> = {
  opener: null,
  holdings: "holdings",
  "etf-lookthrough": "lookthrough",
  allocation: "allocation",
  "trade-count": "tradeCount",
  "ticker-race": "tickerRace",
  "top-ticker": "topTicker",
  "holding-time": "holdingTime",
  options: "options",
  "worst-days": "worstDays",
  listings: "listings",
  "held-through": "heldThrough",
  clock: "clock",
  halves: "halves",
  awards: "awards",
  "trader-age": "traderAge",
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
  if (summary.card) {
    const ids = summary.card.lines.map((line) => line.id).join(",");
    if (ids !== SCORE_IDS.join(",")) problems.push("the card must carry all six lines in SCORE_IDS order");
    for (const line of summary.card.lines) {
      if (!Number.isInteger(line.score) || line.score < 0 || line.score > 99) problems.push(`card line "${line.id}" has a score outside 0 to 99`);
    }
  }
  if (summary.guess && summary.tradeCount && summary.guess.options[summary.guess.answerIndex] !== summary.tradeCount.trades) {
    problems.push("the guess's answer must be the real trade count");
  }
  if (summary.worstDays && summary.worstDays.days.length !== 5) problems.push("worstDays must list five days");
  return problems;
}
