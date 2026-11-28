import { bigDayVerb, formatCount, momentText, monthName, playableSlides, plural, receipt, shortDate } from "@/components/slides/format";
import { APP } from "@/lib/config";
import type { ArchetypeId, RecapSummary, SlideId } from "@/lib/contracts";
import { MOMENTS } from "@/lib/moments";
import { appAddress } from "@/lib/share/format";
import { toShareCard } from "@/lib/share/project";

/**
 * Everything the screens print, read from a Recap Summary. This file is the
 * same in every round 2 version folder, so a version can be lifted out whole.
 * It works for a trades recap and a holdings recap; sections a person does
 * not have come back empty rather than missing.
 */
export function buildContent(summary: RecapSummary) {
  const slides = playableSlides(summary);
  const position = (id: SlideId) => Math.max(0, slides.indexOf(id));
  const pad = (n: number) => String(n).padStart(2, "0");

  const tc = summary.tradeCount ?? { trades: 0, buys: 0, sells: 0, tickers: 0 };
  const yp = summary.yearPicture;
  const perDay = new Map((yp?.days ?? []).map((d) => [d.date, d.trades]));
  let dayOfYear = 0;
  const months = Array.from({ length: 12 }, (_, m) => {
    const length = new Date(Date.UTC(summary.year, m + 1, 0)).getUTCDate();
    const start = dayOfYear;
    dayOfYear += length;
    return {
      index: m,
      short: monthName(m, "short"),
      long: monthName(m),
      /** Blank cells before the 1st, Sunday first. */
      lead: new Date(Date.UTC(summary.year, m, 1)).getUTCDay(),
      /** Days of the year before this month. */
      start,
      /** Trades on each day of the month, 0 when none. */
      days: Array.from({ length }, (_, d) => perDay.get(`${summary.year}-${pad(m + 1)}-${pad(d + 1)}`) ?? 0),
      trades: yp?.monthlyTrades[m] ?? 0,
      busiest: yp?.busiestMonth.month === m,
    };
  });
  const daysInYear = dayOfYear;
  /** 0-based day of the year for a YYYY-MM-DD date. */
  const ordinalOf = (iso: string) => {
    const [, m, d] = iso.split("-").map(Number);
    return (months[m - 1]?.start ?? 0) + d - 1;
  };

  const day = summary.nov5 ?? { action: "nothing" as const, buys: 0, sells: 0, tickers: [], quiz: null };
  const moment = momentText(MOMENTS["nov5-selloff"]);
  const dayCount = day.action === "bought" ? day.buys : day.action === "sold" ? day.sells : day.buys + day.sells;
  const quiz = day.quiz ? receipt(day.quiz, day) : null;

  const card = toShareCard(summary, { showDollars: false });
  const stats: { label: string; value: string }[] = [];
  if (summary.mode === "trades" && summary.tradeCount) {
    stats.push({ label: plural(tc.trades, "Trade"), value: formatCount(tc.trades) });
    const top = summary.topTickers?.[0]?.symbol;
    if (top) stats.push({ label: "Top ticker", value: top });
    if (yp) stats.push({ label: "Busiest", value: monthName(yp.busiestMonth.month, "short") });
  } else {
    const h = summary.holdings;
    if (h) stats.push({ label: plural(h.positions, "Position"), value: formatCount(h.positions) });
    if (h?.biggest) stats.push({ label: "Biggest", value: h.biggest.symbol });
    if (summary.dividends) stats.push({ label: plural(summary.dividends.payments, "Payout"), value: formatCount(summary.dividends.payments) });
  }

  return {
    app: APP.name,
    address: appAddress(),
    year: summary.year,
    mode: summary.mode,
    landing: {
      lead: `Your ${summary.year},`,
      tail: "as a story.",
      support: "Connect a brokerage and get a one-minute recap of how you actually traded.",
      cta: "Connect your brokerage",
      trust: "Read-only access. We never see or store your brokerage password.",
    },
    /** Story chrome: how many segments, and which one each screen sits on (0-based). */
    story: {
      total: slides.length,
      tradeCount: position("trade-count"),
      yearPicture: position("year-picture"),
      nov5: position("nov5"),
      finale: position("finale"),
    },
    trades: {
      total: formatCount(tc.trades),
      unit: plural(tc.trades, "trade"),
      buys: formatCount(tc.buys),
      sells: formatCount(tc.sells),
      tickers: formatCount(tc.tickers),
      buyPct: tc.trades > 0 ? Math.round((tc.buys / tc.trades) * 100) : 0,
      raw: tc,
    },
    calendar: {
      tradingDays: formatCount(yp?.tradingDays ?? 0),
      months,
      daysInYear,
      maxPerDay: Math.max(1, ...(yp?.days ?? []).map((d) => d.trades)),
      maxPerMonth: Math.max(1, ...(yp?.monthlyTrades ?? [])),
      busiestMonth: {
        index: yp?.busiestMonth.month ?? 0,
        name: monthName(yp?.busiestMonth.month ?? 0),
        short: monthName(yp?.busiestMonth.month ?? 0, "short"),
        trades: formatCount(yp?.busiestMonth.trades ?? 0),
      },
      busiestDay: {
        iso: yp?.busiestDay.date ?? "",
        month: yp ? Number(yp.busiestDay.date.split("-")[1]) - 1 : 0,
        /** 1-based day of the month. */
        day: yp ? Number(yp.busiestDay.date.split("-")[2]) : 0,
        ordinal: yp ? ordinalOf(yp.busiestDay.date) : 0,
        label: yp ? shortDate(yp.busiestDay.date) : "",
        trades: formatCount(yp?.busiestDay.trades ?? 0),
      },
    },
    nov5: {
      date: moment.date,
      ordinal: ordinalOf(MOMENTS["nov5-selloff"].date),
      title: moment.title ?? "",
      fact: moment.fact ?? "",
      count: formatCount(dayCount),
      n: dayCount,
      verb: bigDayVerb(day),
      tickers: day.tickers,
      said: quiz?.said ?? "",
      did: quiz?.did ?? "",
    },
    finale: {
      id: summary.archetype.id as ArchetypeId,
      archetype: summary.archetype.name,
      words: summary.archetype.name.split(" "),
      roast: summary.roast.text,
      stats,
    },
    card: {
      archetype: card.archetype.name,
      words: card.archetype.name.split(" "),
      roast: card.roast,
      trades: formatCount(card.trades ?? 0),
      tickers: card.tickers,
      busiestMonth: card.busiestMonth == null ? "" : monthName(card.busiestMonth),
      monthly: months.map((m) => ({ short: m.short, trades: m.trades, busiest: m.busiest })),
      address: appAddress(),
    },
  };
}

export type Content = ReturnType<typeof buildContent>;

/**
 * Font size at which the longest word of `name` still fits `width`, capped at
 * `max`. `em` is the face's average letter width as a share of the font size.
 */
export function fitName(name: string, width: number, max: number, em: number): number {
  const longest = Math.max(1, ...name.split(" ").map((w) => w.length));
  return Math.min(max, Math.floor(width / (longest * em)));
}
