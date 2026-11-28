import type { ShareCardDraft, ShareImageSize } from "@/lib/contracts";
import { appAddress, formatCount, formatMoney } from "../../format";
import { drawable, fitText, textWidth } from "../../text";
import { MONTHS_SHORT } from "../../project";
import { plateMetrics, type PlateFace } from "./fonts";

/**
 * Everything about a Plate Index share image that depends on measuring text,
 * worked out before drawing. Each shape is laid out on its own.
 */

interface TextBox {
  maxWidth: number;
  maxLines: number;
  maxSize: number;
  minSize: number;
}

interface Spec {
  pad: number;
  /** Side of the square plate that holds the piece. */
  plate: number;
  name: TextBox;
  roast: TextBox;
  /** The same boxes for a card with no piece, where the words have the whole width. */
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
    plate: 700,
    name: { maxWidth: 920, maxLines: 2, maxSize: 156, minSize: 84 },
    roast: { maxWidth: 920, maxLines: 6, maxSize: 42, minSize: 30 },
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
    plate: 580,
    name: { maxWidth: 336, maxLines: 3, maxSize: 84, minSize: 46 },
    roast: { maxWidth: 336, maxLines: 9, maxSize: 28, minSize: 20 },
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
    plate: 440,
    name: { maxWidth: 620, maxLines: 2, maxSize: 88, minSize: 46 },
    roast: { maxWidth: 620, maxLines: 4, maxSize: 26, minSize: 19 },
    nameAlone: { maxWidth: 1104, maxLines: 2, maxSize: 132, minSize: 72 },
    roastAlone: { maxWidth: 1000, maxLines: 3, maxSize: 34, minSize: 24 },
    label: 17,
    brand: 26,
    figure: 54,
    ticker: 26,
    rule: 2,
  },
};

export const NAME_TRACKING = -0.015;
export const NAME_LEADING = 0.96;
export const ROAST_LEADING = 1.4;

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
}

export interface PlateLayout {
  size: ShareImageSize;
  /** The card's piece, or null for a card made before the piece existed. */
  piece: NonNullable<ShareCardDraft["piece"]> | null;
  header: string;
  name: TextBlock;
  roast: TextBlock;
  stats: PlateStat[];
  dollars: { label: string; value: string }[];
  address: string;
}

function block(face: PlateFace, text: string, box: TextBox, letterSpacing = 0): TextBlock {
  const metrics = plateMetrics(face);
  const fit = fitText({ text: drawable(text, metrics), metrics, letterSpacing, ...box });
  return { face, lines: fit.lines, fontSize: fit.fontSize };
}

/** The roast is never cut: when it will not fit at the smallest size, it takes the lines it needs. */
function roastBlock(text: string, box: TextBox): TextBlock {
  const fitted = block("sans", text, box);
  if (fitted.lines.join(" ") === drawable(text, plateMetrics("sans"))) return fitted;
  return block("sans", text, { ...box, maxLines: 40, maxSize: box.minSize });
}

const TOP_LABEL = ["", "Top ticker", "Top two", "Top three"];

export function plateLayout(card: ShareCardDraft, size: ShareImageSize): PlateLayout {
  const spec = PLATE_SPEC[size];
  const piece = card.piece && card.piece.tiles.length > 0 ? card.piece : null;

  const stats: PlateStat[] = [];
  if (card.trades != null) stats.push({ label: card.trades === 1 ? "Trade" : "Trades", value: formatCount(card.trades) });
  else if (card.positions != null) stats.push({ label: card.positions === 1 ? "Position" : "Positions", value: formatCount(card.positions) });
  const tickers = card.tickers.slice(0, 3);
  if (tickers.length > 0) {
    stats.push({ label: card.mode === "holdings" ? (tickers.length === 1 ? "Holding" : "Top holdings") : TOP_LABEL[tickers.length], tickers });
  }
  if (card.busiestMonth != null) stats.push({ label: "Busiest", value: MONTHS_SHORT[card.busiestMonth] });

  const dollars: PlateLayout["dollars"] = [];
  if (card.dollars) {
    const { currency, biggestBuy, dividendsTotal } = card.dollars;
    if (biggestBuy) dollars.push({ label: "Biggest buy", value: `${biggestBuy.symbol} ${formatMoney(biggestBuy.amount, currency)}` });
    if (dividendsTotal != null) dollars.push({ label: "Dividends", value: formatMoney(dividendsTotal, currency) });
  }

  return {
    size,
    piece,
    header: card.coverageLabel ? `MY 2026 ARCHETYPE · ${card.coverageLabel.toUpperCase()}` : "MY 2026 ARCHETYPE",
    name: block("serif", card.archetype.name, piece ? spec.name : spec.nameAlone, NAME_TRACKING),
    roast: roastBlock(card.roast, piece ? spec.roast : spec.roastAlone),
    stats,
    dollars,
    address: appAddress(),
  };
}

/** Width of a line as drawn, for callers that place things beside text. */
export function lineWidth(text: string, face: PlateFace, fontSize: number, letterSpacing = 0): number {
  return textWidth(text, plateMetrics(face), fontSize, letterSpacing);
}
