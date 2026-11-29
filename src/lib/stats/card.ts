import type {
  CardLine,
  HoldingTimeSection,
  HoldingsSection,
  ScoreId,
  SlideId,
  TopTickerSection,
  TraderCard,
  WorstDaysSection,
} from "@/lib/contracts";
import { CARD_SCALES as S } from "./scales";

const clamp99 = (x: number) => Math.max(0, Math.min(99, Math.round(x)));
/** 99 × ln(1 + x) / ln(1 + full), 0 for x ≤ 0. */
export const logCurve = (x: number, full: number) => (x > 0 ? (99 * Math.log1p(x)) / Math.log1p(full) : 0);
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/* ---------- The six scales ---------- */

export function activityScore(tradesPerMonth: number): number {
  return clamp99(logCurve(tradesPerMonth, S.activity.fullAtTradesPerMonth));
}

/** `bought` and `sold`: how many of the worst days had at least one buy, and at least one sell. */
export function nerveScore(f: { bought: number; sold: number; heldThrough: boolean }): number {
  const n = S.nerve;
  return clamp99(n.base + f.bought * n.perWorstDayBought - f.sold * n.perWorstDaySold + (f.heldThrough ? n.heldThroughBonus : 0));
}

/** `typicalHoldDays` null means nothing bought was sold: the hold half is full. */
export function patienceScore(f: { typicalHoldDays: number | null; stillHeldPct: number }): number {
  const hold = f.typicalHoldDays == null ? 1 : Math.min(1, logCurve(Math.max(0, f.typicalHoldDays), S.patience.fullAtHoldDays) / 99);
  const still = Math.max(0, Math.min(100, f.stillHeldPct)) / 100;
  return clamp99(99 * (S.patience.holdWeight * hold + (1 - S.patience.holdWeight) * still));
}

export function loyaltyScore(sharePct: number): number {
  return clamp99(99 * Math.sqrt(Math.max(0, Math.min(100, sharePct)) / 100));
}

export function rangeScore(count: number): number {
  return count <= 1 ? 0 : clamp99((99 * Math.log(count)) / Math.log(S.range.fullAtTickers));
}

export function incomeScore(paymentsPerYear: number): number {
  return clamp99(logCurve(paymentsPerYear, S.income.fullAtPaymentsPerYear));
}

/* ---------- Building the card ---------- */

export interface CardFacts {
  mode: "trades" | "holdings";
  historyComplete: boolean;
  /** The slides that play; a line whose slide does not play names "finale". */
  slides: SlideId[];
  coveredDays: number;
  trades: number;
  tradeDays: number;
  tickers: number;
  worstDays: WorstDaysSection | null;
  heldThrough: boolean;
  holdingTime: HoldingTimeSection | null;
  topTicker: TopTickerSection | null;
  holdings: HoldingsSection | null;
  dividendPayments: number;
}

/** Trades per covered month, the activity scale's input (also read by trader age). */
export function tradesPerMonth(trades: number, coveredDays: number): number {
  return trades / (Math.max(coveredDays, S.activity.minCoveredDays) / 30.44);
}

const SYNCING = "history still syncing";

/**
 * The Trader Card: six lines on the fixed scales above. Each line names the
 * slide that explains it (docs/spec.md "Slides"), the holdings-mode slides
 * for a holdings recap. A line whose input cannot be known yet scores 0 and
 * says why in its note.
 */
export function buildCard(f: CardFacts): TraderCard {
  const trades = f.mode === "trades";
  const plays = (slide: SlideId): SlideId => (f.slides.includes(slide) ? slide : "finale");
  const line = (id: ScoreId, score: number, note: string, slide: SlideId): CardLine => ({ id, score, note, slide: plays(slide) });

  // Activity
  const activity = trades
    ? line("activity", activityScore(tradesPerMonth(f.trades, f.coveredDays)), `${plural(f.trades, "trade")} on ${plural(f.tradeDays, "day")}`, "trade-count")
    : line("activity", 0, f.historyComplete ? "no trades in 2026" : SYNCING, "opener");

  // Nerve
  const known = f.worstDays?.days.filter((d) => d.action !== "no-data").length ?? 0;
  let nerve: CardLine;
  const nerveSlide: SlideId = trades ? "worst-days" : "held-through";
  if (known === 0 && !f.heldThrough) {
    nerve = line("nerve", 0, f.historyComplete ? "no worst days in your coverage" : SYNCING, nerveSlide);
  } else {
    const bought = f.worstDays?.bought ?? 0;
    const sold = f.worstDays?.sold ?? 0;
    const of = known === 5 ? "the 5 worst days" : `${known} worst days covered`;
    const note =
      !trades && f.heldThrough
        ? "sold nothing through the correction"
        : bought > 0
          ? `bought on ${bought} of ${of}`
          : sold > 0
            ? `sold on ${sold} of ${of}`
            : known > 0
              ? `sat out ${known === 5 ? "all 5 worst days" : `${known} worst days`}`
              : "sold nothing through the correction";
    nerve = line("nerve", nerveScore({ bought, sold, heldThrough: f.heldThrough }), note, nerveSlide);
  }

  // Patience
  let patience: CardLine;
  if (!trades) {
    patience = f.historyComplete
      ? line("patience", patienceScore({ typicalHoldDays: null, stillHeldPct: 100 }), "sold nothing in 2026", "held-through")
      : line("patience", 0, SYNCING, "held-through");
  } else if (!f.holdingTime) {
    patience = line("patience", 0, f.historyComplete ? "no buys to measure" : SYNCING, "holding-time");
  } else {
    const h = f.holdingTime;
    const note = h.typicalHoldDays != null ? `typical hold: ${plural(h.typicalHoldDays, "day")}` : `${h.stillHeldPct}% of buys still held`;
    patience = line("patience", patienceScore(h), note, "holding-time");
  }

  // Loyalty
  let loyalty: CardLine;
  if (trades) {
    loyalty = f.topTicker
      ? line("loyalty", loyaltyScore(f.topTicker.sharePct), `${f.topTicker.sharePct}% of trades in ${f.topTicker.symbol}`, "top-ticker")
      : line("loyalty", 0, "no tickers to count", "top-ticker");
  } else {
    const biggest = f.holdings?.biggest;
    loyalty = biggest
      ? line("loyalty", loyaltyScore(biggest.weightPct), `${biggest.weightPct}% in ${biggest.symbol}`, "holdings")
      : line("loyalty", 0, "no positions to weigh", "holdings");
  }

  // Range
  let range: CardLine;
  if (trades) {
    range = line("range", rangeScore(f.tickers), plural(f.tickers, "ticker"), "ticker-race");
  } else {
    const n = f.holdings?.positions ?? 0;
    range = line("range", rangeScore(n), n === 0 ? "no positions" : n === 1 ? "one position" : plural(n, "position"), f.slides.includes("etf-lookthrough") ? "etf-lookthrough" : "holdings");
  }

  // Income
  const perYear = (f.dividendPayments * 365) / Math.max(f.coveredDays, S.income.minCoveredDays);
  const income =
    f.dividendPayments > 0
      ? line("income", incomeScore(perYear), plural(f.dividendPayments, "payout"), "holdings")
      : line("income", 0, f.historyComplete ? "no dividends in 2026" : SYNCING, "holdings");

  return { lines: [activity, nerve, patience, loyalty, range, income] };
}
