import {
  bigDayVerb,
  formatCount,
  momentText,
  monthName,
  periodLabel,
  playableSlides,
  plural,
  receipt,
  shortDate,
} from "@/components/slides/format";
import type { RecapSummary, SlideId } from "@/lib/contracts";
import { APP } from "@/lib/config";
import { MOMENTS } from "@/lib/moments";
import { appAddress } from "@/lib/share/format";
import { toShareCard } from "@/lib/share/project";

/**
 * Everything the six lab screens print, derived from one Recap Summary with
 * the app's own formatting and share projection. Every version renders this
 * same content, so the versions differ only in how it looks.
 */

/** Same text as `READ_ONLY_LINE` in the connect button, which lives in a client module. */
const READ_ONLY_LINE = "Read-only access. We never see or store your brokerage password.";

const pad = (n: number) => String(n).padStart(2, "0");

export interface CalendarDay {
  day: number;
  iso: string;
  trades: number;
  covered: boolean;
}

export interface CalendarMonth {
  index: number;
  name: string;
  short: string;
  /** Weekday of the 1st, Sunday = 0. */
  lead: number;
  /** Weekday of the 1st, Monday = 0. */
  leadMon: number;
  days: CalendarDay[];
  trades: number;
  busiest: boolean;
}

export function labContent(s: RecapSummary) {
  const tc = s.tradeCount!;
  const yp = s.yearPicture!;
  const day = s.nov5!;
  const slides = playableSlides(s);
  const at = (id: SlideId) => slides.indexOf(id);

  const counts = new Map(yp.days.map((d) => [d.date, d.trades]));
  const maxDay = Math.max(1, ...yp.days.map((d) => d.trades));
  const maxMonth = Math.max(1, ...yp.monthlyTrades);
  const months: CalendarMonth[] = Array.from({ length: 12 }, (_, m) => {
    const first = new Date(Date.UTC(s.year, m, 1)).getUTCDay();
    const length = new Date(Date.UTC(s.year, m + 1, 0)).getUTCDate();
    return {
      index: m,
      name: monthName(m),
      short: monthName(m, "short"),
      lead: first,
      leadMon: (first + 6) % 7,
      trades: yp.monthlyTrades[m] ?? 0,
      busiest: m === yp.busiestMonth.month,
      days: Array.from({ length }, (_, i) => {
        const iso = `${s.year}-${pad(m + 1)}-${pad(i + 1)}`;
        return { day: i + 1, iso, trades: counts.get(iso) ?? 0, covered: iso >= s.coverage.start && iso <= s.coverage.end };
      }),
    };
  });

  const moment = momentText(MOMENTS["nov5-selloff"]);
  const count = day.action === "bought" ? day.buys : day.action === "sold" ? day.sells : day.buys + day.sells;
  const quiz = day.quiz ? receipt(day.quiz, day) : null;

  const card = toShareCard(s, { showDollars: false });

  return {
    appName: APP.name,
    recapYear: s.year,
    address: appAddress(),
    period: periodLabel(s.coverage),
    landing: {
      kicker: "Your year in the market",
      headline: "Your 2026, as a story.",
      sentence:
        "Connect a brokerage and get a one-minute recap of how you actually traded: your busiest month, the ticker you couldn't quit, and what you did on Nov 5.",
      button: "Connect your brokerage",
      readOnly: READ_ONLY_LINE,
      demo: "Watch a sample year",
    },
    /** Story chrome: how many segments, and which one each slide is (0-based). */
    story: {
      total: slides.length,
      tradeCount: at("trade-count"),
      yearPicture: at("year-picture"),
      nov5: at("nov5"),
      finale: at("finale"),
    },
    trades: {
      eyebrow: `Trades · ${periodLabel(s.coverage)}`,
      lead: "You made",
      total: tc.trades,
      totalText: formatCount(tc.trades),
      unit: `${plural(tc.trades, "trade")}.`,
      buys: tc.buys,
      sells: tc.sells,
      tickers: tc.tickers,
      buyPct: tc.trades > 0 ? Math.round((tc.buys / tc.trades) * 100) : 0,
      stats: [
        { label: plural(tc.buys, "Buy", "Buys"), value: formatCount(tc.buys) },
        { label: plural(tc.sells, "Sell", "Sells"), value: formatCount(tc.sells) },
        { label: plural(tc.tickers, "Ticker", "Tickers"), value: formatCount(tc.tickers) },
      ],
      tape: (s.topTickers ?? []).map((t) => t.symbol),
    },
    year: {
      eyebrow: `Trade days · ${periodLabel(s.coverage)}`,
      tradingDays: yp.tradingDays,
      headline: `You traded on ${formatCount(yp.tradingDays)} ${plural(yp.tradingDays, "day")}.`,
      months,
      maxDay,
      maxMonth,
      busiestMonth: {
        index: yp.busiestMonth.month,
        name: monthName(yp.busiestMonth.month),
        short: monthName(yp.busiestMonth.month, "short"),
        trades: yp.busiestMonth.trades,
        detail: `${formatCount(yp.busiestMonth.trades)} ${plural(yp.busiestMonth.trades, "trade")}`,
      },
      busiestDay: {
        iso: yp.busiestDay.date,
        label: shortDate(yp.busiestDay.date),
        trades: yp.busiestDay.trades,
        detail: `${formatCount(yp.busiestDay.trades)} ${plural(yp.busiestDay.trades, "trade")}`,
      },
    },
    nov5: {
      date: moment.date,
      title: moment.title,
      fact: moment.fact,
      eyebrow: moment.title ? `${moment.date} · ${moment.title}` : `${moment.date}, 2026`,
      lead: `On ${moment.date}, you made`,
      action: day.action,
      count,
      countText: day.action === "nothing" ? "0" : formatCount(count),
      unit: day.action === "nothing" ? "trades." : `${bigDayVerb(day)}.`,
      tickers: day.tickers,
      said: quiz?.said ?? null,
      did: quiz?.did ?? null,
      matches: quiz?.matches ?? null,
      quizLabel: "Quiz receipt",
      stamp: quiz ? (quiz.matches ? "Checks out" : "Not quite") : null,
    },
    finale: finaleContent(s),
    card: {
      archetype: card.archetype.name,
      roast: card.roast,
      trades: card.trades ?? 0,
      tradesText: formatCount(card.trades ?? 0),
      tickers: card.tickers,
      busiestMonth: card.busiestMonth == null ? null : monthName(card.busiestMonth),
      busiestShort: card.busiestMonth == null ? null : monthName(card.busiestMonth, "short"),
      monthly: card.monthlyTrades ?? [],
      coverageLabel: card.coverageLabel,
      /** The card never carries dollar figures here: `showDollars` is false. */
      year: s.year,
    },
  };
}

export type LabContent = ReturnType<typeof labContent>;

/**
 * The finale for any person, trades or holdings mode, with the three small
 * stats the app's finale picks (see `finaleStats` in the Finale slide).
 */
export function finaleContent(s: RecapSummary) {
  const slides = playableSlides(s);
  const stats: { label: string; value: string; mono: boolean }[] = [];
  if (s.mode === "trades" && s.tradeCount) {
    stats.push({ label: plural(s.tradeCount.trades, "Trade", "Trades"), value: formatCount(s.tradeCount.trades), mono: false });
    const top = s.topTickers?.[0]?.symbol;
    if (top) stats.push({ label: "Top ticker", value: top, mono: true });
    if (s.yearPicture) stats.push({ label: "Busiest", value: monthName(s.yearPicture.busiestMonth.month, "short"), mono: false });
  } else {
    if (s.holdings) stats.push({ label: plural(s.holdings.positions, "Position", "Positions"), value: formatCount(s.holdings.positions), mono: false });
    if (s.holdings?.biggest) stats.push({ label: "Biggest", value: s.holdings.biggest.symbol, mono: true });
    if (s.dividends) stats.push({ label: plural(s.dividends.payments, "Payout", "Payouts"), value: formatCount(s.dividends.payments), mono: false });
  }
  return {
    mode: s.mode,
    eyebrow: `Your archetype · ${periodLabel(s.coverage)}`,
    name: s.archetype.name,
    words: s.archetype.name.split(" "),
    roast: s.roast.text,
    stats,
    sample: "Sample data",
    story: { total: slides.length, current: slides.indexOf("finale") },
  };
}

export type FinaleContent = ReturnType<typeof finaleContent>;

/**
 * A display size in px for an archetype name, so long names such as
 * "Dividend Aristocrat" or "Full Port: NVDA" still fit. `em` is the font's
 * average glyph width as a share of its size.
 */
export function nameSize(name: string, { max, min, width, em }: { max: number; min: number; width: number; em: number }): number {
  const longest = Math.max(...name.split(" ").map((w) => w.length));
  return Math.round(Math.max(min, Math.min(max, width / (longest * em))));
}

