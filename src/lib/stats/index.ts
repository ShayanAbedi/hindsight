import {
  RECAP_YEAR,
  SLIDE_ORDER,
  SLIDE_SECTION,
  type AutopilotSection,
  type BigDaySection,
  type BiggestBuySection,
  type CouldntQuitSection,
  type Coverage,
  type DividendsSection,
  type FeesSection,
  type HeldThroughSection,
  type ListingMoment,
  type OptionsSection,
  type QuizKey,
  type RecapInput,
  type RecapStats,
  type SlideId,
  type TradeCountSection,
  type YearPictureSection,
} from "@/lib/contracts";
import { MARKET_HOLIDAYS_2026, MOMENTS } from "@/lib/moments";
import { traderAge } from "./age";
import { pickArchetype, type ArchetypeFacts } from "./archetype";
import { buildCard, tradesPerMonth } from "./card";
import { guessSection } from "./guess";
import { stampReceipt } from "./quiz";
import {
  awardsSection,
  clockSection,
  halvesSection,
  holdingTimeSection,
  matchLots,
  streaksSection,
  tickerRaceSection,
  topTickerSection,
  worstDaysSection,
  type Lot,
} from "./story";
import {
  addDays,
  isMarketDay,
  dayNumber,
  dayOfMonth,
  daysBetween,
  maxDate,
  minDate,
  monthIndex,
  weekStart,
  weekdaysBetween,
} from "./dates";
import { allocationSection, cashShare, holdingsSection, lookthroughSection, viewHoldings } from "./holdings";
import { fiat, toRecords, type CashRecord, type TradeRecord } from "./records";
import { ARCHETYPE_THRESHOLDS, AUTOPILOT, HELD_THROUGH_WINDOW, KNIFE_WINDOWS, SHOW_SINCE_AFTER } from "./thresholds";

export { ARCHETYPE_RULES, pickArchetype, type ArchetypeFacts } from "./archetype";
export { tradeDay } from "./dates";
export { ARCHETYPE_THRESHOLDS } from "./thresholds";

/** Market sessions from `from` to `to`, both included. */
function marketDaysBetween(from: string, to: string): number {
  let count = 0;
  for (let day = from; day <= to; day = addDays(day, 1)) if (isMarketDay(day, MARKET_HOLIDAYS_2026)) count++;
  return count;
}

const YEAR_START = `${RECAP_YEAR}-01-01`;
const YEAR_END = `${RECAP_YEAR}-12-31`;
const LISTINGS = [
  { symbol: "SPCX", moment: "spcx-listing" },
  { symbol: "ANT", moment: "ant-listing" },
] as const;
/** The moments a rookie opener can anchor to, in date order. */
const ROOKIE_ANCHORS = ["nov5-selloff", "ant-listing", "nov23-rebound"] as const;

const roundCents = (n: number) => Math.round(n * 100) / 100;
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
const bySymbol = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Highest count first, then alphabetical. */
function ranked(counts: Map<string, number>): [string, number][] {
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || bySymbol(a[0], b[0]));
}

function increment(map: Map<string, number>, key: string, by = 1) {
  map.set(key, (map.get(key) ?? 0) + by);
}

/** The currency with the most votes; ties go alphabetically so the result is stable. */
function dominant(votes: (string | null)[]): string | null {
  const counts = new Map<string, number>();
  for (const v of votes) if (v) increment(counts, v);
  return ranked(counts)[0]?.[0] ?? null;
}

/**
 * SEAM (owned by the stats area). Pure and synchronous: the same input always
 * gives the same output. Picks the slides that apply and the archetype.
 * `generatedAt` is derived from `asOf` (the day after it, midnight UTC) to
 * keep the function pure; the build job may overwrite it with the real time.
 */
export function computeRecap(input: RecapInput): RecapStats {
  // --- Accounts ---------------------------------------------------------------
  // Real accounts feed the recap. With none on the grant, the paper accounts do instead (a paper recap); the two never mix.
  const paperRecap = input.accounts.length > 0 && input.accounts.every((a) => a.isPaper);
  const paperIds = new Set(paperRecap ? [] : input.accounts.filter((a) => a.isPaper).map((a) => a.id));
  const counted = input.accounts.filter((a) => !paperIds.has(a.id));
  const noHistoryIds = new Set(counted.filter((a) => a.historyUnavailable).map((a) => a.id));
  const withHistory = counted.filter((a) => !a.historyUnavailable);
  // An account refused by the transactions endpoint will not sync on a rebuild, so it cannot hold the build in pending.
  const status: RecapStats["status"] = withHistory.some((a) => !a.initialSyncCompleted) ? "history-pending" : "complete";
  /** Claims that something did NOT happen need every counted account's full history. */
  const historyComplete = status === "complete" && noHistoryIds.size === 0 && withHistory.length > 0;

  // --- Transactions -----------------------------------------------------------
  const end = minDate(maxDate(input.asOf.slice(0, 10), YEAR_START), YEAR_END);
  const txns = input.transactions.filter((t) => !paperIds.has(t.accountId) && !noHistoryIds.has(t.accountId));
  const { trades, cash: cashRecords } = toRecords(txns, YEAR_START, end);

  // --- Coverage ---------------------------------------------------------------
  const firsts = withHistory
    .map((a) => a.firstTransactionDate?.slice(0, 10))
    .filter((d): d is string => !!d)
    .sort();
  const earliestFirst = firsts[0] ?? null;
  let start = earliestFirst && earliestFirst > YEAR_START ? earliestFirst : YEAR_START;
  // Activity the data actually has always counts as covered.
  const firstActivity = [trades[0]?.day, cashRecords[0]?.day].filter((d): d is string => !!d).sort()[0];
  if (firstActivity && firstActivity < start) start = firstActivity;
  if (start > end) start = end;
  const coverage: Coverage = {
    start,
    end,
    fullYear: earliestFirst != null && earliestFirst < YEAR_START,
    showSince: start > SHOW_SINCE_AFTER,
  };
  const covers = (date: string) => date >= coverage.start && date <= coverage.end;

  // --- Currency and holdings --------------------------------------------------
  const positions = input.positions.filter((p) => !paperIds.has(p.accountId));
  const cashBalances = counted.flatMap((a) => a.cash);
  const currency =
    dominant(trades.map((t) => t.currency)) ??
    dominant([...positions.map((p) => fiat(p.currency)), ...cashBalances.map((c) => fiat(c.currency))]) ??
    dominant(cashRecords.map((c) => c.currency));
  const view = viewHoldings(positions, cashBalances, currency);
  const holdings = holdingsSection(view);
  const mode: RecapStats["mode"] = trades.length > 0 ? "trades" : "holdings";

  // --- Trade aggregates ---------------------------------------------------------
  const tickerCounts = new Map<string, number>();
  let buys = 0;
  let sells = 0;
  for (const t of trades) {
    if (t.side === "buy") buys++;
    else sells++;
    if (t.ticker) increment(tickerCounts, t.ticker);
  }
  const flips = roundTrips(trades);
  const recurring = recurringBuys(trades);

  const tradeCount: TradeCountSection | null =
    mode === "trades"
      ? {
          trades: trades.length,
          buys,
          sells,
          tickers: tickerCounts.size,
          otherCurrencyTrades: trades.filter((t) => t.currency !== currency).length,
          marketDays: marketDaysBetween(coverage.start, coverage.end),
        }
      : null;

  const topTickers =
    mode === "trades" && tickerCounts.size >= 2
      ? ranked(tickerCounts)
          .slice(0, 5)
          .map(([symbol, n]) => ({ symbol, trades: n, sharePct: pct(n, trades.length) }))
      : null;

  // --- Big days, listings, held-through -----------------------------------------
  const quiz = input.quiz ?? {};
  const bigDay = (id: "nov5-selloff" | "nov23-rebound"): BigDaySection | null => {
    const date = MOMENTS[id].date;
    if (!covers(date)) return null;
    const day = trades.filter((t) => t.day === date);
    const dayBuys = day.filter((t) => t.side === "buy").length;
    const daySells = day.length - dayBuys;
    if (day.length === 0 && !historyComplete) return null;
    const dayTickers = new Map<string, number>();
    for (const t of day) if (t.ticker) increment(dayTickers, t.ticker);
    // Only Nov 5 is a quiz moment.
    const asked = id === "nov5-selloff";
    const quizKey: QuizKey | null = asked && historyComplete ? { bought: dayBuys > 0, sold: daySells > 0, held: day.length === 0, "not-watching": day.length === 0 } : null;
    return {
      action: dayBuys && daySells ? "both" : dayBuys ? "bought" : daySells ? "sold" : "nothing",
      buys: dayBuys,
      sells: daySells,
      tickers: ranked(dayTickers)
        .slice(0, 3)
        .map(([s]) => s),
      quiz: stampReceipt(asked ? quiz[id] : undefined, quizKey),
      quizKey,
    };
  };

  const listingMoments: ListingMoment[] = [];
  for (const { symbol, moment } of LISTINGS) {
    const own = trades.filter((t) => t.ticker === symbol);
    const holdsNow = view.merged.some((h) => h.symbol === symbol && h.kind !== "option");
    if (own.length === 0 && !holdsNow) continue;
    const listingDay = MOMENTS[moment].date;
    const ownBuys = own.filter((t) => t.side === "buy").length;
    const quizKey: QuizKey | null =
      historyComplete && covers(listingDay) ? { bought: ownBuys > 0, sold: own.length - ownBuys > 0, held: holdsNow, "not-watching": own.length === 0 && !holdsNow } : null;
    listingMoments.push({
      symbol,
      tradedOnListingDay: own.some((t) => t.day === listingDay),
      firstTradeDate: own[0]?.day ?? null,
      firstAction: own[0] ? (own[0].side === "buy" ? "bought" : "sold") : null,
      trades: own.length,
      holdsNow,
      quiz: stampReceipt(quiz[moment], quizKey),
      quizKey,
    });
  }

  const heldThrough = ((): HeldThroughSection | null => {
    const [from, to] = HELD_THROUGH_WINDOW;
    if (!historyComplete || !holdings || !covers(from) || !covers(to)) return null;
    if (trades.some((t) => t.side === "sell" && t.day >= from && t.day <= to)) return null;
    // A position whose first 2026 buy came on or after the window opened may not have been held through it.
    const firstBuy = new Map<string, string>();
    for (const t of trades) if (t.side === "buy" && t.ticker && !firstBuy.has(t.ticker)) firstBuy.set(t.ticker, t.day);
    const positionsHeld = view.merged.filter((h) => (firstBuy.get(h.symbol) ?? "") < from).length;
    return positionsHeld > 0 ? { sells: 0, positionsHeld } : null;
  })();

  // --- Archetype ----------------------------------------------------------------
  const coveredWeekdays = weekdaysBetween(coverage.start, coverage.end);
  const windowWeekdays = KNIFE_WINDOWS.reduce(
    (n, [a, b]) => n + weekdaysBetween(maxDate(a, coverage.start), minDate(b, coverage.end)),
    0,
  );
  const inKnifeWindow = (day: string) => KNIFE_WINDOWS.some(([a, b]) => day >= a && day <= b);
  const dividendRecords = cashRecords.filter((c) => c.kind === "dividend");
  const top = ranked(tickerCounts)[0];
  const facts: ArchetypeFacts = {
    mode,
    trades: trades.length,
    buys,
    sells,
    soldToOpenTrades: trades.filter((t) => t.opening === "sto").length,
    boughtToOpenTrades: trades.filter((t) => t.opening === "bto").length,
    boughtListingOnDayOne: trades.some(
      (t) => t.side === "buy" && LISTINGS.some((l) => l.symbol === t.ticker && MOMENTS[l.moment].date === t.day),
    ),
    windowBuys: trades.filter((t) => t.side === "buy" && inKnifeWindow(t.day)).length,
    windowExpectedShare: coveredWeekdays > 0 ? windowWeekdays / coveredWeekdays : 0,
    closingSells: flips.closingSells,
    quickSells: flips.quickSells,
    topTicker: top ? { symbol: top[0], trades: top[1] } : null,
    tickers: tickerCounts.size,
    recurringBuys: recurring.recurringBuys,
    dividendMonths: new Set(dividendRecords.map((d) => monthIndex(d.day))).size,
    cashPct: cashShare(view),
    coverageStart: coverage.start,
  };

  // --- The new story -------------------------------------------------------------
  const lots = matchLots(trades);
  const optionUnderlyings = new Set(
    positions.filter((p) => p.instrument?.option || p.instrument?.kind === "option").map((p) => (p.instrument.option?.underlying || p.instrument.symbol).toUpperCase()),
  );
  const holdsNow = (lot: Lot) =>
    lot.isOption ? optionUnderlyings.has(lot.ticker) : view.merged.some((h) => h.symbol === lot.ticker && h.kind !== "option");
  const streaks = mode === "trades" ? streaksSection(trades, historyComplete) : null;
  const holdingTime = mode === "trades" ? holdingTimeSection(lots, holdsNow, coverage.end, historyComplete) : null;
  const topTicker = mode === "trades" ? topTickerSection(trades, lots) : null;
  const worstDays = worstDaysSection(trades, coverage, historyComplete, quiz);
  const dividends = dividendsSection(cashRecords, currency, coverage);
  const coveredDays = daysBetween(coverage.start, coverage.end) + 1;
  const perMonth = tradesPerMonth(trades.length, coveredDays);
  const fundValue = view.merged.reduce((sum, h) => sum + (h.kind === "etf" || h.kind === "fund" ? (h.value ?? 0) : 0), 0);
  const single = view.merged.length === 1 ? view.merged[0] : null;

  // --- Assemble -------------------------------------------------------------------
  const stats: RecapStats = {
    version: 1,
    year: RECAP_YEAR,
    generatedAt: `${addDays(end, 1)}T00:00:00Z`,
    mode,
    status,
    coverage,
    currency,
    slides: [],
    opener: openerFor(coverage),
    holdings,
    lookthrough: lookthroughSection(view, holdings),
    allocation: mode === "holdings" ? allocationSection(view) : null,
    tradeCount,
    yearPicture: mode === "trades" ? yearPicture(trades, coverage) : null,
    topTickers,
    couldntQuit: mode === "trades" ? flips.section : null,
    biggestBuy: biggestBuy(trades, currency),
    options: optionsSection(trades),
    nov5: bigDay("nov5-selloff"),
    nov23: bigDay("nov23-rebound"),
    listings: listingMoments.length > 0 ? listingMoments : null,
    autopilot: recurring.section,
    heldThrough,
    dividends,
    fees: feesSection(trades, cashRecords, currency),
    guess: tradeCount
      ? guessSection(tradeCount.trades, tradeCount.trades + 7 * tradeCount.tickers + 13 * (tradeCount.buys % 7))
      : null,
    streaks,
    tickerRace: mode === "trades" ? tickerRaceSection(trades) : null,
    topTicker,
    holdingTime,
    worstDays,
    clock: clockSection(trades),
    halves: halvesSection(trades, coverage),
    awards: awardsSection({
      historyComplete,
      trades: trades.length,
      buys,
      sells,
      holdingTime,
      lots,
      streaks,
      positions: view.merged.map((h) => h.symbol),
      dividendMonths: dividends?.months ?? 0,
    }),
    traderAge: traderAge({
      trades: trades.length,
      tradesPerMonth: perMonth,
      typicalHoldDays: holdingTime?.typicalHoldDays ?? null,
      optionsPct: pct(trades.filter((t) => t.isOption).length, trades.length),
      fundPct: view.total > 0 ? Math.round((fundValue / view.total) * 100) : 0,
      singleFund: single && (single.kind === "etf" || single.kind === "fund") ? single.symbol : null,
      dividendPayments: dividends?.payments ?? 0,
      historyComplete,
    }),
    card: null,
    archetype: pickArchetype(facts),
    ...(paperRecap ? { paperRecap } : {}),
    // A silent account is named here too, though it does not count as missing history above.
    notices: { paperAccountsExcluded: paperIds.size, accountsWithoutHistory: noHistoryIds.size + withHistory.filter((a) => a.historySilent).length },
  };
  stats.slides = SLIDE_ORDER.filter((id: SlideId) => {
    const section = SLIDE_SECTION[id];
    return section == null || stats[section as keyof RecapStats] != null;
  });
  stats.card = buildCard({
    mode,
    historyComplete,
    slides: stats.slides,
    coveredDays,
    trades: trades.length,
    tradeDays: new Set(trades.map((t) => t.day)).size,
    tickers: tickerCounts.size,
    worstDays,
    heldThrough: heldThrough != null,
    holdingTime,
    topTicker,
    holdings,
    dividendPayments: dividends?.payments ?? 0,
  });
  return stats;
}

function openerFor(coverage: Coverage): RecapStats["opener"] {
  if (!coverage.showSince) return { variant: "standard", firstMomentAfterStart: null };
  const anchor = ROOKIE_ANCHORS.find((id) => MOMENTS[id].date >= coverage.start && MOMENTS[id].date <= coverage.end);
  return { variant: "rookie", firstMomentAfterStart: anchor ?? null };
}

function yearPicture(trades: TradeRecord[], coverage: Coverage): YearPictureSection | null {
  if (trades.length === 0) return null;
  const perDay = new Map<string, number>();
  const monthly = new Array<number>(12).fill(0);
  for (const t of trades) {
    increment(perDay, t.day);
    monthly[monthIndex(t.day)]++;
  }
  const days = [...perDay.entries()].sort((a, b) => bySymbol(a[0], b[0])).map(([date, n]) => ({ date, trades: n }));
  let busiestMonth = { month: monthIndex(coverage.start), trades: -1 };
  for (let m = monthIndex(coverage.start); m <= monthIndex(coverage.end); m++) {
    if (monthly[m] > busiestMonth.trades) busiestMonth = { month: m, trades: monthly[m] };
  }
  let busiestDay = days[0];
  for (const d of days) if (d.trades > busiestDay.trades) busiestDay = d;
  return { days, monthlyTrades: monthly, busiestMonth, busiestDay: { ...busiestDay }, tradingDays: days.length };
}

/**
 * Round trips: a buy followed later by a sell of the same ticker, shares and
 * options tracked apart. Also the fastest flip and how many closing sells
 * came soon after the most recent buy (for the scalper rule).
 */
function roundTrips(trades: TradeRecord[]) {
  const state = new Map<string, { open: boolean; lastBuy: string | null }>();
  const trips = new Map<string, number>();
  let fastest: { symbol: string; days: number } | null = null;
  let closingSells = 0;
  let quickSells = 0;
  for (const t of trades) {
    if (!t.ticker) continue;
    const key = `${t.isOption ? "o" : "s"}:${t.ticker}`;
    const s = state.get(key) ?? { open: false, lastBuy: null };
    state.set(key, s);
    if (t.openingBuy) {
      s.open = true;
      s.lastBuy = t.day;
    } else if (t.closingSell) {
      closingSells++;
      if (s.lastBuy) {
        const gap = daysBetween(s.lastBuy, t.day);
        if (gap <= ARCHETYPE_THRESHOLDS.scalperDays) quickSells++;
        if (!fastest || gap < fastest.days || (gap === fastest.days && t.ticker < fastest.symbol)) {
          fastest = { symbol: t.ticker, days: gap };
        }
      }
      if (s.open) {
        increment(trips, t.ticker);
        s.open = false;
      }
    }
  }
  const best = ranked(trips)[0];
  const section: CouldntQuitSection | null = best ? { symbol: best[0], roundTrips: best[1], fastestFlip: fastest } : null;
  return { section, closingSells, quickSells };
}

/** Recurring share buys of one ticker at a weekly, biweekly or monthly cadence. */
function recurringBuys(trades: TradeRecord[]) {
  const buyDays = new Map<string, string[]>();
  for (const t of trades) {
    if (t.isOption || !t.openingBuy || !t.ticker) continue;
    const list = buyDays.get(t.ticker) ?? [];
    if (list[list.length - 1] !== t.day) list.push(t.day);
    buyDays.set(t.ticker, list);
  }
  const found: AutopilotSection[] = [];
  for (const [symbol, days] of buyDays) {
    if (days.length < AUTOPILOT.minBuys) continue;
    const gaps = days.slice(1).map((d, i) => daysBetween(days[i], d));
    const sorted = [...gaps].sort((a, b) => a - b);
    const median = sorted[Math.floor((sorted.length - 1) / 2)];
    for (const cadence of ["weekly", "biweekly", "monthly"] as const) {
      const [lo, hi] = AUTOPILOT.bands[cadence];
      if (median < lo || median > hi) continue;
      const inBand = gaps.filter((g) => g >= lo && g <= hi).length;
      if (inBand / gaps.length < AUTOPILOT.regularShare) continue;
      const dom = days.map(dayOfMonth).sort((a, b) => a - b);
      found.push({
        symbol,
        buys: days.length,
        cadence,
        typicalDayOfMonth: cadence === "monthly" ? dom[Math.floor((dom.length - 1) / 2)] : null,
      });
    }
  }
  found.sort((a, b) => b.buys - a.buys || bySymbol(a.symbol, b.symbol));
  return { section: found[0] ?? null, recurringBuys: found.reduce((n, f) => n + f.buys, 0) };
}

function biggestBuy(trades: TradeRecord[], currency: string | null): BiggestBuySection | null {
  if (!currency) return null;
  let best: TradeRecord | null = null;
  for (const t of trades) {
    if (!t.openingBuy || !t.ticker || t.currency !== currency || t.gross == null) continue;
    if (!best || t.gross > best.gross!) best = t;
  }
  return best ? { symbol: best.ticker!, date: best.day, amount: roundCents(best.gross!), currency } : null;
}

function optionsSection(trades: TradeRecord[]): OptionsSection | null {
  const opts = trades.filter((t) => t.isOption);
  if (opts.length === 0) return null;
  const calls = opts.filter((t) => t.optionType === "CALL").length;
  const puts = opts.filter((t) => t.optionType === "PUT").length;
  const callsPct = pct(calls, calls + puts);
  const underlyings = new Map<string, number>();
  for (const t of opts) if (t.ticker) increment(underlyings, t.ticker);
  return {
    trades: opts.length,
    callsPct,
    putsPct: calls + puts > 0 ? 100 - callsPct : 0,
    soldToOpenPct: pct(opts.filter((t) => t.opening === "sto").length, opts.length),
    sameWeekExpiries: opts.filter(
      (t) => t.opening && t.expiration && weekStart(t.expiration.slice(0, 10)) === weekStart(t.day),
    ).length,
    topUnderlying: ranked(underlyings)[0]?.[0] ?? null,
  };
}

function dividendsSection(records: CashRecord[], currency: string | null, coverage: Coverage): DividendsSection | null {
  const payments = records.filter((r) => r.kind === "dividend");
  if (payments.length === 0) return null;
  const perPayer = new Map<string, { amount: number; count: number }>();
  let total = 0;
  let inCurrency = 0;
  for (const p of payments) {
    const own = currency != null && p.currency === currency;
    if (own) {
      total += p.amount;
      inCurrency++;
    }
    if (!p.ticker) continue;
    const e = perPayer.get(p.ticker) ?? { amount: 0, count: 0 };
    e.count++;
    if (own) e.amount += p.amount;
    perPayer.set(p.ticker, e);
  }
  const topPayer =
    [...perPayer.entries()].sort((a, b) => b[1].amount - a[1].amount || b[1].count - a[1].count || bySymbol(a[0], b[0]))[0]?.[0] ??
    null;
  const coveredDays = dayNumber(coverage.end) - dayNumber(coverage.start) + 1;
  return {
    payments: payments.length,
    payers: perPayer.size,
    topPayer,
    months: new Set(payments.map((p) => monthIndex(p.day))).size,
    everyNDays: Math.round(coveredDays / payments.length),
    reinvestments: records.filter((r) => r.kind === "reinvestment").length,
    total: roundCents(total),
    currency: inCurrency > 0 ? currency : null,
  };
}

/** A floor: FEE rows plus the fee field on trades and dividend rows. Only the dominant currency is summed. */
function feesSection(trades: TradeRecord[], records: CashRecord[], currency: string | null): FeesSection | null {
  let count = 0;
  let total = 0;
  const add = (amount: number, cur: string | null) => {
    if (amount <= 0) return;
    count++;
    if (currency != null && cur === currency) total += amount;
  };
  for (const t of trades) add(t.fee, t.currency);
  for (const r of records) add(r.kind === "fee" ? r.amount || r.fee : r.fee, r.currency);
  const rounded = roundCents(total);
  return rounded > 0 ? { count, total: rounded, currency } : null;
}
