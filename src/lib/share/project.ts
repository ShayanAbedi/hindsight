import type { Coverage, RecapSummary, ShareCardDraft, ShareDesign, SharePalette } from "@/lib/contracts";
import type { LookId } from "@/lib/look";

export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** "since Mar 3" when coverage is under six months, otherwise null. */
export function coverageLabel(coverage: Coverage): string | null {
  if (!coverage.showSince) return null;
  // Read the date-only string directly so no timezone can shift the day.
  const [, month, day] = coverage.start.split("-").map(Number);
  return `since ${MONTHS_SHORT[month - 1]} ${day}`;
}

/**
 * Projects a Recap Summary onto the Share Card. This is the only path from a
 * summary to anything public, so it copies fields one by one: nothing is
 * spread, and the dollars block is built only when the person opted in.
 * Fees never reach a card. The Trader Card, trader age and rank are counts,
 * scores and facts only; a summary without them gives a card without them.
 * The design, the palette and the name are the person's own choices for the
 * card, not anything from the summary.
 */
export interface ShareCardOptions {
  showDollars: boolean;
  look?: LookId;
  design?: ShareDesign;
  palette?: SharePalette;
  /** Already validated (`cleanShareName`). */
  name?: string | null;
}

export function toShareCard(summary: RecapSummary, { showDollars, look, design, palette, name }: ShareCardOptions): ShareCardDraft {
  const traded = summary.topTickers?.map((t) => t.symbol) ?? [];
  const held = summary.holdings?.top.map((t) => t.symbol) ?? [];
  const tickers = (summary.mode === "trades" && traded.length > 0 ? traded : held).slice(0, 3);

  return {
    mode: summary.mode,
    archetype: {
      id: summary.archetype.id,
      name: summary.archetype.name,
      ticker: summary.archetype.ticker,
    },
    roast: summary.roast.text,
    coverageLabel: coverageLabel(summary.coverage),
    trades: summary.tradeCount?.trades ?? null,
    tickers,
    busiestMonth: summary.yearPicture?.busiestMonth.month ?? null,
    monthlyTrades: summary.yearPicture ? [...summary.yearPicture.monthlyTrades] : null,
    positions: summary.holdings?.positions ?? null,
    ...(summary.card ? { card: { lines: summary.card.lines.map((line) => ({ id: line.id, score: line.score, note: line.note, slide: line.slide })) } } : {}),
    ...(summary.traderAge ? { traderAge: summary.traderAge.age } : {}),
    ...(summary.rank
      ? { rank: { number: summary.rank.number, of: summary.rank.of, standout: summary.rank.standout ? { score: summary.rank.standout.score, topPct: summary.rank.standout.topPct } : null } }
      : {}),
    ...(look ? { look } : {}),
    ...(design ? { design } : {}),
    ...(palette ? { palette } : {}),
    ...(name ? { name } : {}),
    dollars: showDollars ? dollarsOf(summary) : null,
  };
}

function dollarsOf(summary: RecapSummary): NonNullable<ShareCardDraft["dollars"]> {
  const { biggestBuy, dividends } = summary;
  return {
    currency: summary.currency ?? biggestBuy?.currency ?? dividends?.currency ?? "USD",
    biggestBuy: biggestBuy ? { symbol: biggestBuy.symbol, amount: biggestBuy.amount } : null,
    dividendsTotal: dividends && dividends.total > 0 ? dividends.total : null,
  };
}

/** True when the summary has a private figure the person could opt in to showing. */
export function hasPrivateFigures(summary: RecapSummary): boolean {
  return summary.biggestBuy != null || (summary.dividends != null && summary.dividends.total > 0);
}
