import type { TraderAgeSection } from "@/lib/contracts";
import { logCurve } from "./card";
import { CARD_SCALES, TRADER_AGE as A } from "./scales";

export interface AgeFacts {
  trades: number;
  tradesPerMonth: number;
  /** Median days from a buy to the sell that closed it; null with no closed round trip. */
  typicalHoldDays: number | null;
  /** Share of trades that were options, 0-100. */
  optionsPct: number;
  /** Share of holdings value in ETFs and funds, 0-100. */
  fundPct: number;
  /** The one position, when it is the only one and a fund. */
  singleFund: string | null;
  dividendPayments: number;
  historyComplete: boolean;
}

const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/**
 * Trader age: a joke number from 18 to 80. It starts at 50 and each term in
 * `TRADER_AGE` moves it (see that file for the sizes). The basis names the
 * trade count first, then the biggest of the other terms, two or three in
 * all, each a plain fact with no dollar figure.
 */
export function traderAge(f: AgeFacts): TraderAgeSection {
  const terms: { years: number; reason: string }[] = [];

  const lead =
    f.trades > 0
      ? { years: (-A.activityYears * logCurve(f.tradesPerMonth, CARD_SCALES.activity.fullAtTradesPerMonth)) / 99, reason: count(f.trades, "trade") }
      : { years: A.noTradesYears, reason: f.historyComplete ? "no trades all year" : "no trades so far" };
  const leadYears = Math.max(-A.activityYears, lead.years);

  const hold = f.typicalHoldDays;
  const holdReason = hold == null ? null : hold === 0 ? "typical hold under a day" : `typical hold of ${count(hold, "day")}`;
  if (hold != null && hold < A.shortHoldUnderDays) terms.push({ years: -A.shortHoldYears, reason: holdReason! });
  else if (hold != null && hold > A.longHoldOverDays) terms.push({ years: A.longHoldYears, reason: holdReason! });

  if (f.optionsPct > 0) terms.push({ years: (-A.optionsYears * Math.min(100, f.optionsPct)) / 100, reason: `${f.optionsPct}% of trades in options` });
  if (f.fundPct > 0) {
    terms.push({ years: (A.fundsYears * Math.min(100, f.fundPct)) / 100, reason: f.singleFund ? `one fund: ${f.singleFund}` : `${f.fundPct}% in funds` });
  }
  if (f.dividendPayments >= A.dividendPayouts) terms.push({ years: A.dividendYears, reason: count(f.dividendPayments, "dividend payout") });

  const raw = A.base + leadYears + terms.reduce((sum, t) => sum + t.years, 0);
  const age = Math.max(A.min, Math.min(A.max, Math.round(raw)));

  const ranked = terms.map((t, i) => ({ ...t, i })).sort((a, b) => Math.abs(b.years) - Math.abs(a.years) || a.i - b.i);
  const basis = [lead.reason, ...ranked.map((t) => t.reason)].slice(0, 3);
  // Fewer than two reasons: add facts that moved nothing, so the slide still has two to show.
  const fallbacks = [
    holdReason,
    f.dividendPayments > 0 ? count(f.dividendPayments, "dividend payout") : null,
    f.trades > 0 && f.optionsPct === 0 && f.historyComplete ? "no options trades" : null,
    f.fundPct === 0 ? "no funds held" : null,
  ];
  for (const extra of fallbacks) {
    if (basis.length >= 2) break;
    if (extra && !basis.includes(extra)) basis.push(extra);
  }
  return { age, basis };
}
