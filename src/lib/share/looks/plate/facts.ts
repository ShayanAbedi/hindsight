import { SCORE_IDS, SCORE_NAMES, type ScoreId, type ShareCardDraft } from "@/lib/contracts";
import { appAddress, formatCount } from "../../format";
import { MONTHS_SHORT } from "../../project";
import { NAME_LEADING, ROAST_LEADING, block, recapNumber, roastBlock, type TextBlock, type TextBox } from "./layout";

/**
 * What a Share Card says, as the strings the Poster, Index and Slip
 * designs draw. Built field by field from the card and never from its
 * `dollars` block, so no design can print an amount.
 */
export interface CardFacts {
  /** "MY 2026 TRADER CARD", with the coverage stamp when coverage is short. */
  header: string;
  address: string;
  name: string;
  roast: string;
  /** A holdings-mode card: no trades to count. */
  holder: boolean;
  /** Trades, or positions for a holder. */
  count: { label: string; value: string } | null;
  tickers: { label: string; symbols: string[] } | null;
  traderAge: string | null;
  /** "Nov" */
  busiest: string | null;
  lines: { id: ScoreId; name: string; score: number; note: string }[];
  /** The line drawn in the accent: the score they rank best on, or failing that their highest. */
  marked: ScoreId | null;
  best: { name: string; score: number; note: string } | null;
  /** "Top 10% for Nerve, among 212 recaps" */
  standing: string | null;
  /** "No. 0007" */
  number: string | null;
}

const TOP_LABEL = ["", "Top ticker", "Top two", "Top three"];

export function cardFacts(card: ShareCardDraft): CardFacts {
  const lines: CardFacts["lines"] = [];
  for (const id of SCORE_IDS) {
    const line = card.card?.lines.find((l) => l.id === id);
    if (line) lines.push({ id, name: SCORE_NAMES[id], score: Math.max(0, Math.min(99, Math.round(line.score))), note: line.note });
  }
  const rank = card.rank ?? null;
  const marked = lines.length === 0 ? null : (rank?.standout?.score ?? lines.reduce((best, line) => (line.score > best.score ? line : best), lines[0]).id);
  const best = lines.find((l) => l.id === marked) ?? null;
  const symbols = card.tickers.slice(0, 3);
  const holder = card.mode === "holdings";
  return {
    header: card.coverageLabel ? `MY 2026 TRADER CARD · ${card.coverageLabel.toUpperCase()}` : "MY 2026 TRADER CARD",
    address: appAddress(),
    name: card.archetype.name,
    roast: card.roast,
    holder,
    count:
      card.trades != null
        ? { label: card.trades === 1 ? "Trade" : "Trades", value: formatCount(card.trades) }
        : card.positions != null
          ? { label: card.positions === 1 ? "Position" : "Positions", value: formatCount(card.positions) }
          : null,
    tickers: symbols.length > 0 ? { label: holder ? (symbols.length === 1 ? "Holding" : "Top holdings") : TOP_LABEL[symbols.length], symbols } : null,
    traderAge: card.traderAge != null ? String(card.traderAge) : null,
    busiest: card.busiestMonth != null ? MONTHS_SHORT[card.busiestMonth] : null,
    lines,
    marked,
    best: best ? { name: best.name, score: best.score, note: best.note } : null,
    standing: rank?.standout ? `Top ${rank.standout.topPct}% for ${SCORE_NAMES[rank.standout.score]}, among ${formatCount(rank.of)} recaps` : null,
    number: rank ? recapNumber(rank.number) : null,
  };
}

/** One labelled fact as a design draws it: a figure in the serif, or tickers in the mono. */
export interface Fact {
  label: string;
  value?: string;
  tickers?: string[];
}

/** Up to `max` short facts in reading order: the count, the top tickers, trader age, the busiest month. */
export function shortFacts(facts: CardFacts, max: number, tickerCount = 1): Fact[] {
  const out: Fact[] = [];
  if (facts.count) out.push(facts.count);
  if (facts.tickers) {
    const symbols = facts.tickers.symbols.slice(0, tickerCount);
    out.push({ label: symbols.length === facts.tickers.symbols.length ? facts.tickers.label : facts.holder ? "Top holding" : "Top ticker", tickers: symbols });
  }
  if (facts.traderAge) out.push({ label: "Trader age", value: facts.traderAge });
  if (facts.busiest) out.push({ label: "Busiest month", value: facts.busiest });
  return out.slice(0, max);
}

/**
 * Fits the archetype name and the roast into `room` px of height together.
 * The roast shrinks first, then the name; the roast is never cut.
 */
export function fitWords(name: string, roast: string, nameBox: TextBox, roastBox: TextBox, room: number, gap: number, tracking: number): { name: TextBlock; roast: TextBlock } {
  let best: { name: TextBlock; roast: TextBlock } | null = null;
  for (let nameMax = nameBox.maxSize; nameMax >= nameBox.minSize; nameMax -= 8) {
    const n = block("serif", name, { ...nameBox, maxSize: nameMax }, tracking);
    for (let roastMax = roastBox.maxSize; roastMax >= roastBox.minSize; roastMax -= 2) {
      const r = roastBlock(roast, { ...roastBox, maxSize: roastMax });
      best = { name: n, roast: r };
      if (wordsHeight(n, r, gap) <= room) return best;
    }
  }
  return best ?? { name: block("serif", name, nameBox, tracking), roast: roastBlock(roast, roastBox) };
}

export function wordsHeight(name: TextBlock, roast: TextBlock, gap: number): number {
  return name.lines.length * name.fontSize * NAME_LEADING + gap + roast.lines.length * roast.fontSize * ROAST_LEADING;
}
