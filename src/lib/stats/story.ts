import type {
  Award,
  ClockSection,
  Coverage,
  HalfYear,
  HalvesSection,
  HoldingTimeSection,
  QuizAnswers,
  QuizKey,
  StreaksSection,
  TickerRaceSection,
  TopTickerSection,
  WorstDaysSection,
} from "@/lib/contracts";
import { MARKET_HOLIDAYS_2026, WORST_DAYS, WORST_DAYS_AS_OF, worstDayMove } from "@/lib/moments";
import { addDays, daysBetween, isMarketDay, minDate, monthIndex, weekdayIndex } from "./dates";
import { stampReceipt } from "./quiz";
import type { TradeRecord } from "./records";
import { AWARDS, CLOCK } from "./scales";

/**
 * The new story's sections. Each takes the trade records the engine already
 * built (sorted by trade day, then time) and returns null when its slide
 * does not apply.
 */

const bySymbol = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const FIRST_HALF_ENDS = "2026-06-30";

function ranked(counts: Map<string, number>): [string, number][] {
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || bySymbol(a[0], b[0]));
}

function tickerCounts(trades: TradeRecord[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const t of trades) if (t.ticker) counts.set(t.ticker, (counts.get(t.ticker) ?? 0) + 1);
  return counts;
}

function distinctDays(trades: TradeRecord[]): string[] {
  const days: string[] = [];
  for (const t of trades) if (days[days.length - 1] !== t.day) days.push(t.day);
  return days;
}

const shortDate = (date: string) => `${MONTHS_SHORT[monthIndex(date)]} ${Number(date.slice(8, 10))}`;

/* ---------- Round trips by lot ---------- */

export interface Lot {
  ticker: string;
  key: string;
  day: string;
  remaining: number;
  isOption: boolean;
}

export interface LotMatch {
  /** Every opening buy, in order, with what is left of it. */
  buys: Lot[];
  /** One entry per buy lot a sell closed (wholly or in part): a closed round trip. */
  pairs: { ticker: string; buyDay: string; sellDay: string; days: number }[];
  /** Closed round trips per ticker. */
  tripsByTicker: Map<string, number>;
}

/**
 * Matches each sell to this year's earlier buys of the same instrument,
 * first in first out. Shares are matched by ticker; options by underlying,
 * type and expiry. A buy with no unit count is one unit; a sell with no
 * unit count closes everything open. Shares bought before 2026 are not in
 * the data, so a sell larger than this year's buys closes only those.
 */
export function matchLots(trades: TradeRecord[]): LotMatch {
  const open = new Map<string, Lot[]>();
  const buys: Lot[] = [];
  const pairs: LotMatch["pairs"] = [];
  const tripsByTicker = new Map<string, number>();
  for (const t of trades) {
    if (!t.ticker) continue;
    const key = t.isOption ? `o:${t.ticker}:${t.optionType}:${t.expiration}` : `s:${t.ticker}`;
    const queue = open.get(key) ?? [];
    open.set(key, queue);
    if (t.openingBuy) {
      const lot: Lot = { ticker: t.ticker, key, day: t.day, remaining: t.units ?? 1, isOption: t.isOption };
      buys.push(lot);
      queue.push(lot);
    } else if (t.closingSell) {
      let left = t.units ?? Infinity;
      while (left > 1e-9 && queue.length > 0) {
        const lot = queue[0];
        const take = Math.min(left, lot.remaining);
        lot.remaining -= take;
        left -= take;
        pairs.push({ ticker: t.ticker, buyDay: lot.day, sellDay: t.day, days: daysBetween(lot.day, t.day) });
        tripsByTicker.set(t.ticker, (tripsByTicker.get(t.ticker) ?? 0) + 1);
        if (lot.remaining <= 1e-9) queue.shift();
      }
    }
  }
  return { buys, pairs, tripsByTicker };
}

/* ---------- Sections ---------- */

/** Longest run of market days with a trade, and (with complete history) the longest silence between trades. */
export function streaksSection(trades: TradeRecord[], historyComplete: boolean): StreaksSection | null {
  if (trades.length === 0) return null;
  const days = distinctDays(trades);
  const marketDays = days.filter((d) => isMarketDay(d, MARKET_HOLIDAYS_2026));

  let best: StreaksSection["longestRun"] = null;
  let runStart = 0;
  for (let i = 0; i < marketDays.length; i++) {
    if (i > 0) {
      let gapHasSession = false;
      for (let d = addDays(marketDays[i - 1], 1); d < marketDays[i]; d = addDays(d, 1)) {
        if (isMarketDay(d, MARKET_HOLIDAYS_2026)) {
          gapHasSession = true;
          break;
        }
      }
      if (gapHasSession) runStart = i;
    }
    const length = i - runStart + 1;
    if (!best || length > best.days) best = { days: length, start: marketDays[runStart], end: marketDays[i] };
  }
  const longestRun = best && best.days >= 2 ? best : null;

  let longestSilence: StreaksSection["longestSilence"] = null;
  if (historyComplete) {
    for (let i = 1; i < days.length; i++) {
      const gap = daysBetween(days[i - 1], days[i]) - 1;
      if (gap >= 1 && (!longestSilence || gap > longestSilence.days)) {
        longestSilence = { days: gap, start: addDays(days[i - 1], 1), end: addDays(days[i], -1) };
      }
    }
  }
  return { longestRun, longestSilence };
}

export function tickerRaceSection(trades: TradeRecord[]): TickerRaceSection | null {
  const counts = tickerCounts(trades);
  if (counts.size < 2) return null;
  const symbols = ranked(counts)
    .slice(0, 5)
    .map(([s]) => s);
  const perMonth = Array.from({ length: 12 }, () => new Array<number>(symbols.length).fill(0));
  for (const t of trades) {
    const i = t.ticker ? symbols.indexOf(t.ticker) : -1;
    if (i >= 0) perMonth[monthIndex(t.day)][i]++;
  }
  const cumulative = perMonth.map((row) => [...row]);
  for (let m = 1; m < 12; m++) for (let i = 0; i < symbols.length; i++) cumulative[m][i] += cumulative[m - 1][i];
  return { symbols, cumulative };
}

export function topTickerSection(trades: TradeRecord[], lots: LotMatch): TopTickerSection | null {
  const top = ranked(tickerCounts(trades))[0];
  if (!top) return null;
  const [symbol, n] = top;
  const own = trades.filter((t) => t.ticker === symbol);
  const days = distinctDays(own);
  let longestGapDays: number | null = null;
  for (let i = 1; i < days.length; i++) longestGapDays = Math.max(longestGapDays ?? 0, daysBetween(days[i - 1], days[i]) - 1);
  const buys = own.filter((t) => t.side === "buy").length;
  return {
    symbol,
    trades: n,
    sharePct: pct(n, trades.length),
    buys,
    sells: own.length - buys,
    firstTrade: own[0].day,
    lastTrade: own[own.length - 1].day,
    roundTrips: lots.tripsByTicker.get(symbol) ?? 0,
    longestGapDays,
  };
}

/**
 * Typical hold (the lower median, so it is a hold that happened), fastest
 * exit, longest hold, and the share of this year's buys never sold. "Still
 * held" is a claim that a sell did not happen, so this needs complete
 * history, and a buy counts as still held only while the position is.
 */
export function holdingTimeSection(
  lots: LotMatch,
  holdsNow: (lot: Lot) => boolean,
  coverageEnd: string,
  historyComplete: boolean,
): HoldingTimeSection | null {
  if (!historyComplete || (lots.buys.length === 0 && lots.pairs.length === 0)) return null;
  const holds = lots.pairs.map((p) => p.days).sort((a, b) => a - b);
  let fastestExit: HoldingTimeSection["fastestExit"] = null;
  let longestHold: HoldingTimeSection["longestHold"] = null;
  for (const p of lots.pairs) {
    if (!fastestExit || p.days < fastestExit.days) fastestExit = { symbol: p.ticker, days: p.days };
    if (!longestHold || p.days > longestHold.days) longestHold = { symbol: p.ticker, days: p.days };
  }
  const stillHeld = lots.buys.filter((b) => b.remaining > 1e-9 && holdsNow(b));
  for (const b of stillHeld) {
    const days = daysBetween(b.day, coverageEnd);
    if (!longestHold || days > longestHold.days) longestHold = { symbol: b.ticker, days };
  }
  return {
    typicalHoldDays: holds.length > 0 ? holds[Math.floor((holds.length - 1) / 2)] : null,
    closedRoundTrips: lots.pairs.length,
    fastestExit,
    longestHold,
    stillHeldPct: pct(stillHeld.length, lots.buys.length),
  };
}

/**
 * The year's five worst S&P 500 days that had happened by the end of
 * coverage, each marked from the person's own trades. Needs complete
 * history ("sat out" is a claim) and at least one of the five inside
 * coverage; a day before coverage starts is "no-data".
 */
export function worstDaysSection(
  trades: TradeRecord[],
  coverage: Coverage,
  historyComplete: boolean,
  quiz: QuizAnswers,
): WorstDaysSection | null {
  if (!historyComplete) return null;
  const five = WORST_DAYS.filter((d) => d.date <= coverage.end).slice(0, 5);
  if (five.length < 5) return null;
  const days = five.map((w) => {
    const movePct = Math.round(worstDayMove(w) * 10) / 10;
    if (w.date < coverage.start) return { date: w.date, movePct, action: "no-data" as const };
    const own = trades.filter((t) => t.day === w.date);
    const b = own.some((t) => t.side === "buy");
    const s = own.some((t) => t.side === "sell");
    return { date: w.date, movePct, action: b && s ? ("both" as const) : b ? ("bought" as const) : s ? ("sold" as const) : ("nothing" as const) };
  });
  if (days.every((d) => d.action === "no-data")) return null;
  const nov5 = days.find((d) => d.date === "2026-11-05" && d.action !== "no-data");
  const quizKey: QuizKey | null = nov5
    ? { bought: nov5.action === "bought" || nov5.action === "both", sold: nov5.action === "sold" || nov5.action === "both", held: nov5.action === "nothing", "not-watching": nov5.action === "nothing" }
    : null;
  return {
    days,
    bought: days.filter((d) => d.action === "bought" || d.action === "both").length,
    sold: days.filter((d) => d.action === "sold" || d.action === "both").length,
    satOut: days.filter((d) => d.action === "nothing").length,
    asOf: minDate(WORST_DAYS_AS_OF, coverage.end),
    quiz: stampReceipt(quiz["nov5-selloff"], quizKey),
    quizKey,
  };
}

const argmax = (xs: number[]) => xs.reduce((best, x, i) => (x > xs[best] ? i : best), 0);

export function clockSection(trades: TradeRecord[]): ClockSection | null {
  if (trades.length < CLOCK.minTrades) return null;
  const weekdays = [0, 0, 0, 0, 0];
  for (const t of trades) {
    const wd = weekdayIndex(t.day);
    if (wd < 5) weekdays[wd]++;
  }
  if (weekdays.every((n) => n === 0)) return null;
  const timed = trades.filter((t) => t.hour != null);
  const hours = timed.length >= CLOCK.minTimedTrades ? new Array<number>(24).fill(0) : null;
  if (hours) for (const t of timed) hours[t.hour!]++;
  return { weekdays, busiestWeekday: argmax(weekdays), hours, busiestHour: hours ? argmax(hours) : null };
}

function half(trades: TradeRecord[]): HalfYear {
  return { trades: trades.length, tradeDays: distinctDays(trades).length, tickers: tickerCounts(trades).size };
}

export function halvesSection(trades: TradeRecord[], coverage: Coverage): HalvesSection | null {
  if (coverage.start > FIRST_HALF_ENDS || coverage.end <= FIRST_HALF_ENDS) return null;
  const first = trades.filter((t) => t.day <= FIRST_HALF_ENDS);
  const second = trades.filter((t) => t.day > FIRST_HALF_ENDS);
  if (first.length === 0 || second.length === 0) return null;
  const before = tickerCounts(first);
  return {
    first: half(first),
    second: half(second),
    newInSecond: [...tickerCounts(second).keys()].filter((s) => !before.has(s)).length,
  };
}

export interface AwardFacts {
  historyComplete: boolean;
  trades: number;
  buys: number;
  sells: number;
  holdingTime: HoldingTimeSection | null;
  lots: LotMatch;
  streaks: StreaksSection | null;
  /** Symbols of current positions. */
  positions: string[];
  dividendMonths: number;
}

/**
 * One to three small prizes from the person's own year, in a fixed order of
 * preference. Never a comparison with anyone and never about a loss; the
 * ones that say something did not happen need complete history.
 */
export function awardsSection(f: AwardFacts): Award[] | null {
  const awards: Award[] = [];
  const exit = f.holdingTime?.fastestExit;
  if (exit && exit.days <= AWARDS.fastestExitMaxDays) {
    const when = exit.days === 0 ? "the same day it was bought" : exit.days === 1 ? "1 day after buying" : `${exit.days} days after buying`;
    awards.push({ id: "fastest-exit", title: "Fastest Exit", detail: `${exit.symbol}, sold ${when}` });
  }
  const returned = ranked(f.lots.tripsByTicker)[0];
  if (returned && returned[1] >= AWARDS.mostReturnedMinTrips) {
    awards.push({ id: "most-returned", title: "Most Returned To", detail: `${returned[0]}, ${returned[1]} round trips` });
  }
  const silence = f.streaks?.longestSilence;
  if (silence && silence.days >= AWARDS.longestSilenceMinDays) {
    const span =
      monthIndex(silence.start) === monthIndex(silence.end)
        ? `in ${MONTHS_LONG[monthIndex(silence.start)]}`
        : `from ${shortDate(silence.start)} to ${shortDate(silence.end)}`;
    awards.push({ id: "longest-silence", title: "Longest Silence", detail: `${silence.days} days without a trade, ${span}` });
  }
  if (f.historyComplete && f.sells === 0 && (f.trades > 0 || f.positions.length > 0)) {
    const detail = f.trades > 0 ? `${f.buys} ${f.buys === 1 ? "buy" : "buys"}, zero sells` : "Zero sells in 2026";
    awards.push({ id: "never-sold", title: "Never Sold", detail });
  }
  const run = f.streaks?.longestRun;
  if (run && run.days >= AWARDS.longestRunMinDays) {
    awards.push({ id: "on-a-roll", title: "On a Roll", detail: `${run.days} market days in a row with a trade` });
  }
  if (f.positions.length === 1) awards.push({ id: "one-and-done", title: "One and Done", detail: `One position: ${f.positions[0]}` });
  if (f.dividendMonths >= AWARDS.steadyPayerMinMonths) {
    awards.push({ id: "payday-regular", title: "Payday Regular", detail: `Dividends in ${f.dividendMonths} months of the year` });
  }
  return awards.length > 0 ? awards.slice(0, AWARDS.max) : null;
}
