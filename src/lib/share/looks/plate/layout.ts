import { SCORE_IDS, SCORE_NAMES, type ScoreId, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { appAddress, formatCount } from "../../format";
import { drawable, fitText } from "../../text";
import { MONTHS_SHORT } from "../../project";
import { plateMetrics, type PlateFace } from "./fonts";

/**
 * Everything about a Plate Index share image that depends on measuring text,
 * worked out before drawing. Each shape is laid out on its own. The image is
 * the finished Trader Card with the archetype, the roast, trader age, the top
 * tickers and the rank or recap number. It never draws a dollar amount.
 */

export interface TextBox {
  maxWidth: number;
  maxLines: number;
  maxSize: number;
  minSize: number;
}

interface Spec {
  pad: number;
  /** Width of the Trader Card, the height of one of its lines, and whether each line prints its fact. */
  card: { width: number; row: number; notes: boolean };
  name: TextBox;
  roast: TextBox;
  /** The rank sentence, set in the serif. */
  standing: TextBox;
  /** The same boxes for a card with no Trader Card, where the words have the whole width. */
  nameAlone: TextBox;
  roastAlone: TextBox;
  /** Small mono labels, the app name, a figure and a ticker. */
  label: number;
  brand: number;
  figure: number;
  ticker: number;
  rule: number;
}

export const PLATE_SPEC: Record<ShareImageSize, Spec> = {
  story: {
    pad: 80,
    card: { width: 920, row: 108, notes: true },
    name: { maxWidth: 920, maxLines: 2, maxSize: 160, minSize: 84 },
    roast: { maxWidth: 920, maxLines: 6, maxSize: 44, minSize: 30 },
    standing: { maxWidth: 400, maxLines: 3, maxSize: 44, minSize: 30 },
    nameAlone: { maxWidth: 920, maxLines: 3, maxSize: 216, minSize: 96 },
    roastAlone: { maxWidth: 920, maxLines: 7, maxSize: 50, minSize: 34 },
    label: 22,
    brand: 34,
    figure: 84,
    ticker: 36,
    rule: 3,
  },
  square: {
    pad: 64,
    card: { width: 500, row: 90, notes: false },
    name: { maxWidth: 412, maxLines: 3, maxSize: 92, minSize: 48 },
    roast: { maxWidth: 412, maxLines: 8, maxSize: 29, minSize: 21 },
    standing: { maxWidth: 600, maxLines: 2, maxSize: 34, minSize: 24 },
    nameAlone: { maxWidth: 952, maxLines: 2, maxSize: 168, minSize: 84 },
    roastAlone: { maxWidth: 952, maxLines: 5, maxSize: 42, minSize: 30 },
    label: 19,
    brand: 30,
    figure: 62,
    ticker: 30,
    rule: 2,
  },
  og: {
    pad: 48,
    card: { width: 500, row: 60, notes: false },
    name: { maxWidth: 560, maxLines: 2, maxSize: 84, minSize: 44 },
    roast: { maxWidth: 560, maxLines: 4, maxSize: 25, minSize: 19 },
    standing: { maxWidth: 290, maxLines: 2, maxSize: 26, minSize: 18 },
    nameAlone: { maxWidth: 1104, maxLines: 2, maxSize: 132, minSize: 72 },
    roastAlone: { maxWidth: 1000, maxLines: 3, maxSize: 34, minSize: 24 },
    label: 17,
    brand: 26,
    figure: 52,
    ticker: 25,
    rule: 2,
  },
};

export const NAME_TRACKING = -0.015;
export const NAME_LEADING = 0.96;
export const ROAST_LEADING = 1.4;
export const STANDING_LEADING = 1.08;

/** Height the story can give the archetype and the roast together, once the header, the card, the facts and the footer have theirs. */
const STORY_WORDS_ROOM = 590;

/** Height of the Trader Card's header row, in units of the size's label. */
export const CARD_HEAD = 2.7;

export interface TextBlock {
  face: PlateFace;
  lines: string[];
  fontSize: number;
}

export interface PlateStat {
  label: string;
  /** A figure or a word, drawn in the serif. */
  value?: string;
  /** Tickers, drawn in the mono. */
  tickers?: string[];
  /** A sentence, drawn in the serif at reading size. */
  text?: TextBlock;
}

export interface PlateCardLine {
  id: ScoreId;
  name: string;
  /** 0 to 99. */
  score: number;
  note: string;
  /** The note fitted to one line under the name, at the sizes that show notes. */
  noteText: TextBlock | null;
}

export interface PlateLayout {
  size: ShareImageSize;
  header: string;
  name: TextBlock;
  roast: TextBlock;
  /** The finished Trader Card, or null for a card made before it existed. */
  card: {
    lines: PlateCardLine[];
    /** The one line drawn in blue: the score they rank best on, or failing that their highest. */
    marked: ScoreId;
    /** "No. 0007", when the recap has a number. */
    number: string | null;
  } | null;
  /** Trader age, top tickers, and the rank or recap number; for a card without a Trader Card, its counts. */
  facts: PlateStat[];
  address: string;
}

export function block(face: PlateFace, text: string, box: TextBox, letterSpacing = 0): TextBlock {
  const metrics = plateMetrics(face);
  const fit = fitText({ text: drawable(text, metrics), metrics, letterSpacing, ...box });
  return { face, lines: fit.lines, fontSize: fit.fontSize };
}

/** The roast is never cut: when it will not fit at the smallest size, it takes the lines it needs. */
export function roastBlock(text: string, box: TextBox): TextBlock {
  const fitted = block("sans", text, box);
  if (fitted.lines.join(" ") === drawable(text, plateMetrics("sans"))) return fitted;
  return block("sans", text, { ...box, maxLines: 40, maxSize: box.minSize });
}

const TOP_LABEL = ["", "Top ticker", "Top two", "Top three"];

/** "No. 0007" */
export function recapNumber(n: number): string {
  return `No. ${String(n).padStart(4, "0")}`;
}

export function cardColumns(size: ShareImageSize): { padX: number; name: number; track: number; score: number } {
  const spec = PLATE_SPEC[size];
  const { width, row, notes } = spec.card;
  const padX = Math.round(width * 0.035);
  const name = Math.round(width * (notes ? 0.42 : 0.27));
  const score = Math.round(row * 0.95);
  return { padX, name, score, track: width - spec.rule * 2 - padX * 2 - name - score };
}

export function plateLayout(card: ShareCardDraft, size: ShareImageSize): PlateLayout {
  const spec = PLATE_SPEC[size];
  const lines: PlateCardLine[] = [];
  const noteBox: TextBox = { maxWidth: cardColumns(size).name - Math.round(spec.label * 0.8), maxLines: 1, maxSize: Math.round(spec.label * 1.05), minSize: Math.round(spec.label * 0.8) };
  for (const id of SCORE_IDS) {
    const line = card.card?.lines.find((l) => l.id === id);
    if (!line) continue;
    lines.push({
      id,
      name: SCORE_NAMES[id],
      score: Math.max(0, Math.min(99, Math.round(line.score))),
      note: line.note,
      noteText: spec.card.notes && line.note ? block("sans", line.note, noteBox) : null,
    });
  }
  const hasCard = lines.length > 0;
  const rank = card.rank ?? null;
  const tickers = card.tickers.slice(0, 3);
  const tickerStat: PlateStat | null =
    tickers.length > 0 ? { label: card.mode === "holdings" ? (tickers.length === 1 ? "Holding" : "Top holdings") : TOP_LABEL[tickers.length], tickers } : null;

  const facts: PlateStat[] = [];
  if (hasCard) {
    if (card.traderAge != null) facts.push({ label: "Trader age", value: String(card.traderAge) });
    if (tickerStat) facts.push(tickerStat);
    if (rank?.standout) {
      const sentence = `Top ${rank.standout.topPct}% for ${SCORE_NAMES[rank.standout.score]}, among ${formatCount(rank.of)} recaps`;
      facts.push({ label: "Where I stand", text: block("serif", sentence, spec.standing, NAME_TRACKING) });
    } else if (rank) {
      facts.push({ label: "Recap number", value: recapNumber(rank.number) });
    }
  } else {
    if (card.trades != null) facts.push({ label: card.trades === 1 ? "Trade" : "Trades", value: formatCount(card.trades) });
    else if (card.positions != null) facts.push({ label: card.positions === 1 ? "Position" : "Positions", value: formatCount(card.positions) });
    if (tickerStat) facts.push(tickerStat);
    if (card.busiestMonth != null) facts.push({ label: "Busiest", value: MONTHS_SHORT[card.busiestMonth] });
  }

  const name = block("serif", card.archetype.name, hasCard ? spec.name : spec.nameAlone, NAME_TRACKING);
  let roast = roastBlock(card.roast, hasCard ? spec.roast : spec.roastAlone);
  if (size === "story" && hasCard) {
    // On the story the words sit above the full-width card: a long name and a long roast together must leave it room.
    const room = STORY_WORDS_ROOM - name.lines.length * name.fontSize * NAME_LEADING;
    for (let max = spec.roast.maxSize - 2; roast.lines.length * roast.fontSize * ROAST_LEADING > room && max >= spec.roast.minSize; max -= 2) {
      roast = roastBlock(card.roast, { ...spec.roast, maxSize: max });
    }
  }

  return {
    size,
    header: card.coverageLabel ? `MY 2026 TRADER CARD · ${card.coverageLabel.toUpperCase()}` : "MY 2026 TRADER CARD",
    name,
    roast,
    card: hasCard
      ? {
          lines,
          marked: rank?.standout?.score ?? lines.reduce((best, line) => (line.score > best.score ? line : best), lines[0]).id,
          number: rank ? recapNumber(rank.number) : null,
        }
      : null,
    facts,
    address: appAddress(),
  };
}

/** Height of the Trader Card as drawn at a size. */
export function cardHeight(layout: PlateLayout): number {
  const spec = PLATE_SPEC[layout.size];
  if (!layout.card) return 0;
  return Math.round(spec.label * CARD_HEAD) + layout.card.lines.length * spec.card.row + spec.rule * 2;
}
