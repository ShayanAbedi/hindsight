import { SCORE_NAMES, type RecapStats } from "@/lib/contracts";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function monthName(month: number): string {
  return MONTH_NAMES[month] ?? "";
}

function monthOf(isoDate: string): string {
  return monthName(Number(isoDate.slice(5, 7)) - 1);
}

/**
 * What the roast model is told. Built field by field from an allowlist, so
 * a dollar amount (biggest buy, dividends total, fees total, any market
 * value) can never reach it: only counts, percentages, month names, day
 * gaps, tickers and the archetype. No account, brokerage or currency detail.
 */
export interface RoastInput {
  archetype: string;
  archetypeId: string;
  archetypeTicker: string | null;
  mode: "trades" | "holdings";
  coverage: { since: string | null; months: number };
  trades: { count: number; buys: number; sells: number; tickers: number; tradingDays: number | null } | null;
  busiestMonth: { month: string; trades: number } | null;
  busiestDay: { month: string; trades: number } | null;
  topTickers: { ticker: string; trades: number; sharePct: number }[];
  roundTrips: { ticker: string; count: number; fastestFlipDays: number | null; fastestFlipTicker: string | null } | null;
  biggestBuy: { ticker: string; month: string } | null;
  options: {
    trades: number;
    callsPct: number;
    putsPct: number;
    soldToOpenPct: number;
    sameWeekExpiries: number;
    topUnderlying: string | null;
  } | null;
  worstDayNov5: { did: string; buys: number; sells: number; tickers: string[] } | null;
  bestDayNov23: { did: string; buys: number; sells: number; tickers: string[] } | null;
  listings: { ticker: string; tradedOnListingDay: boolean; firstMove: string | null; trades: number; stillHolds: boolean }[];
  autopilot: { ticker: string; buys: number; cadence: string } | null;
  heldThroughCorrection: { positionsHeld: number } | null;
  holdings: { positions: number; top: { ticker: string; weightPct: number }[]; cashPct: number | null } | null;
  dividends: { payments: number; payers: number; months: number; everyNDays: number | null; topPayer: string | null } | null;
  feeCount: number | null;
  /** The six Trader Card lines: score name, 0-99 score and the plain fact behind it (never a dollar amount). */
  card: { line: string; score: number; fact: string }[];
  traderAge: { age: number; basedOn: string[] } | null;
  /** The year's five worst S&P 500 days and what they did on each. */
  worstDays: { days: { date: string; did: string }[]; bought: number; sold: number; satOut: number } | null;
  awards: { title: string; detail: string }[];
}

function coverageMonths(start: string, end: string): number {
  const s = Number(start.slice(5, 7));
  const e = Number(end.slice(5, 7));
  return Math.max(1, e - s + 1);
}

export function buildRoastInput(stats: RecapStats): RoastInput {
  const { tradeCount, yearPicture, couldntQuit, options, nov5, nov23 } = stats;
  return {
    archetype: stats.archetype.name,
    archetypeId: stats.archetype.id,
    archetypeTicker: stats.archetype.ticker,
    mode: stats.mode,
    coverage: {
      since: stats.coverage.showSince ? `${monthOf(stats.coverage.start)} ${Number(stats.coverage.start.slice(8, 10))}` : null,
      months: coverageMonths(stats.coverage.start, stats.coverage.end),
    },
    trades: tradeCount
      ? {
          count: tradeCount.trades,
          buys: tradeCount.buys,
          sells: tradeCount.sells,
          tickers: tradeCount.tickers,
          tradingDays: yearPicture?.tradingDays ?? null,
        }
      : null,
    busiestMonth: yearPicture
      ? { month: monthName(yearPicture.busiestMonth.month), trades: yearPicture.busiestMonth.trades }
      : null,
    busiestDay: yearPicture
      ? { month: monthOf(yearPicture.busiestDay.date), trades: yearPicture.busiestDay.trades }
      : null,
    topTickers: (stats.topTickers ?? []).map((t) => ({ ticker: t.symbol, trades: t.trades, sharePct: t.sharePct })),
    roundTrips: couldntQuit
      ? {
          ticker: couldntQuit.symbol,
          count: couldntQuit.roundTrips,
          fastestFlipDays: couldntQuit.fastestFlip?.days ?? null,
          fastestFlipTicker: couldntQuit.fastestFlip?.symbol ?? null,
        }
      : null,
    biggestBuy: stats.biggestBuy ? { ticker: stats.biggestBuy.symbol, month: monthOf(stats.biggestBuy.date) } : null,
    options: options
      ? {
          trades: options.trades,
          callsPct: options.callsPct,
          putsPct: options.putsPct,
          soldToOpenPct: options.soldToOpenPct,
          sameWeekExpiries: options.sameWeekExpiries,
          topUnderlying: options.topUnderlying,
        }
      : null,
    worstDayNov5: nov5 ? { did: nov5.action, buys: nov5.buys, sells: nov5.sells, tickers: [...nov5.tickers] } : null,
    bestDayNov23: nov23 ? { did: nov23.action, buys: nov23.buys, sells: nov23.sells, tickers: [...nov23.tickers] } : null,
    listings: (stats.listings ?? []).map((l) => ({
      ticker: l.symbol,
      tradedOnListingDay: l.tradedOnListingDay,
      firstMove: l.firstAction,
      trades: l.trades,
      stillHolds: l.holdsNow,
    })),
    autopilot: stats.autopilot
      ? { ticker: stats.autopilot.symbol, buys: stats.autopilot.buys, cadence: stats.autopilot.cadence }
      : null,
    heldThroughCorrection: stats.heldThrough ? { positionsHeld: stats.heldThrough.positionsHeld } : null,
    holdings: stats.holdings
      ? {
          positions: stats.holdings.positions,
          top: stats.holdings.top.map((h) => ({ ticker: h.symbol, weightPct: h.weightPct })),
          cashPct: stats.holdings.cashPct,
        }
      : null,
    dividends: stats.dividends
      ? {
          payments: stats.dividends.payments,
          payers: stats.dividends.payers,
          months: stats.dividends.months,
          everyNDays: stats.dividends.everyNDays,
          topPayer: stats.dividends.topPayer,
        }
      : null,
    feeCount: stats.fees?.count ?? null,
    card: (stats.card?.lines ?? []).map((l) => ({ line: SCORE_NAMES[l.id], score: l.score, fact: l.note })),
    traderAge: stats.traderAge ? { age: stats.traderAge.age, basedOn: [...stats.traderAge.basis] } : null,
    worstDays: stats.worstDays
      ? {
          days: stats.worstDays.days.map((d) => ({
            date: `${monthOf(d.date)} ${Number(d.date.slice(8, 10))}`,
            did: d.action === "nothing" ? "sat out" : d.action === "no-data" ? "before their data starts" : d.action,
          })),
          bought: stats.worstDays.bought,
          sold: stats.worstDays.sold,
          satOut: stats.worstDays.satOut,
        }
      : null,
    awards: (stats.awards ?? []).map((a) => ({ title: a.title, detail: a.detail })),
  };
}

/** Every number the model was given, for checking it did not invent one. */
export function numbersIn(input: RoastInput): Set<string> {
  const found = new Set<string>(["2026"]);
  for (const match of JSON.stringify(input).matchAll(/\d+(?:\.\d+)?/g)) found.add(match[0]);
  return found;
}

/** Tickers the model was given; the only all-caps words a roast may use besides a few allowed abbreviations. */
export function tickersIn(input: RoastInput): Set<string> {
  const found = new Set<string>();
  const add = (t: string | null | undefined) => t && found.add(t.toUpperCase());
  add(input.archetypeTicker);
  input.topTickers.forEach((t) => add(t.ticker));
  add(input.roundTrips?.ticker);
  add(input.roundTrips?.fastestFlipTicker);
  add(input.biggestBuy?.ticker);
  add(input.options?.topUnderlying);
  input.worstDayNov5?.tickers.forEach(add);
  input.bestDayNov23?.tickers.forEach(add);
  input.listings.forEach((l) => add(l.ticker));
  add(input.autopilot?.ticker);
  input.holdings?.top.forEach((h) => add(h.ticker));
  add(input.dividends?.topPayer);
  // Card facts and award details carry tickers in plain text ("32% of trades in NVDA").
  for (const text of [...input.card.map((c) => c.fact), ...input.awards.map((a) => a.detail), ...(input.traderAge?.basedOn ?? [])]) {
    for (const word of text.match(/\b[A-Z][A-Z0-9.]{0,5}\b/g) ?? []) if (/^[A-Z]{2,}/.test(word)) add(word);
  }
  return found;
}
