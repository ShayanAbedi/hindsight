import { SLIDE_ORDER, SLIDE_SECTION, type RecapSummary, type SlideId } from "@/lib/contracts";
import { GLYPHS, fallbackGlyph, type Box } from "./glyphs";
import { splitGrid, type Cell } from "./layout";
import { hashString, mulberry32 } from "./random";

/**
 * The Piece: one artwork per person, drawn from their Recap Summary. It sits
 * on a 6x6 grid cut into one tile per story slide; each tile holds a small
 * drawing made from that slide's own numbers. The recap reveals one tile per
 * slide and the finale shows the whole piece.
 *
 * Pure and deterministic: the same summary always gives the same piece. It is
 * built from counts, shares and dates only, never a dollar amount, so it is
 * safe on a public Share Card.
 */

export const PIECE_GRID = 6;

/** "ink" is the main mark, "soft" a quieter one, "accent" the single coloured mark of the whole piece. */
export type PieceTone = "ink" | "soft" | "accent";

/** Coordinates are in grid units, 0 to `PIECE_GRID`, shared by the whole piece. */
export type PieceShape =
  | { kind: "rect"; x: number; y: number; w: number; h: number; tone: PieceTone; fill: boolean }
  | { kind: "circle"; cx: number; cy: number; r: number; tone: PieceTone; fill: boolean }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number; tone: PieceTone };

export interface PieceTile extends Cell {
  /** The slide this tile is revealed on. */
  slide: SlideId;
  /** Placard text for the tile, such as "The count". */
  label: string;
  shapes: PieceShape[];
}

export interface Piece {
  version: 1;
  grid: typeof PIECE_GRID;
  /** In the order the slides play, so `tiles.slice(0, n)` is the piece after n slides. */
  tiles: PieceTile[];
}

const LABELS: Record<SlideId, string> = {
  opener: "Untitled",
  holdings: "The holdings",
  "etf-lookthrough": "The look-through",
  allocation: "The allocation",
  "trade-count": "The count",
  "year-picture": "The calendar",
  "top-tickers": "The favourites",
  "couldnt-quit": "The loop",
  "biggest-buy": "The big one",
  options: "The contracts",
  nov5: "The worst day",
  nov23: "The best day",
  listings: "The listings",
  autopilot: "The routine",
  "held-through": "The hold",
  dividends: "The payouts",
  fees: "The fees",
  "ticker-race": "ticker-race",
  "top-ticker": "top-ticker",
  "holding-time": "holding-time",
  "worst-days": "worst-days",
  "clock": "clock",
  "halves": "halves",
  "awards": "awards",
  "trader-age": "trader-age",
  finale: "The portrait",
};

/** Bigger numbers get the bigger tiles. */
const WEIGHT: Partial<Record<SlideId, number>> = {
  "year-picture": 10,
  "trade-count": 9,
  holdings: 8,
  "top-tickers": 7,
  allocation: 7,
  dividends: 6,
  "couldnt-quit": 5,
  options: 5,
  listings: 5,
  "etf-lookthrough": 5,
  autopilot: 4,
  "biggest-buy": 4,
  nov5: 3,
  nov23: 3,
  "held-through": 3,
  fees: 2,
};

/** Which tile carries the piece's one accent mark, first match wins. */
const ACCENT_PRIORITY: SlideId[] = ["nov5", "year-picture", "holdings", "trade-count"];

const TILE_PADDING = 0.18;

/** The slides that get a tile: every applicable slide between the opener and the finale. */
export function pieceSlides(summary: RecapSummary): SlideId[] {
  const seen = new Set<SlideId>();
  for (const id of summary.slides) {
    if (!(SLIDE_ORDER as readonly string[]).includes(id) || id === "opener" || id === "finale") continue;
    const section = SLIDE_SECTION[id];
    if (section && summary[section] == null) continue;
    seen.add(id);
  }
  return [...seen];
}

/** Everything that makes one person's year different from another's, as a seed. */
export function pieceSeed(summary: RecapSummary): number {
  return hashString(
    JSON.stringify([
      summary.archetype.id,
      summary.mode,
      summary.coverage.start,
      summary.tradeCount && [summary.tradeCount.trades, summary.tradeCount.buys, summary.tradeCount.sells, summary.tradeCount.tickers],
      summary.yearPicture && [summary.yearPicture.monthlyTrades, summary.yearPicture.tradingDays],
      summary.topTickers?.map((t) => [t.symbol, t.trades]),
      summary.holdings && [summary.holdings.positions, summary.holdings.top.map((t) => [t.symbol, t.weightPct])],
      summary.dividends && [summary.dividends.payments, summary.dividends.payers],
    ]),
  );
}

export function buildPiece(summary: RecapSummary): Piece {
  const rand = mulberry32(pieceSeed(summary));
  const slides = pieceSlides(summary);
  const ids: SlideId[] = slides.length > 0 ? slides : ["finale"];

  // Cut the grid, then hand the largest cells to the weightiest slides.
  const cells = splitGrid(PIECE_GRID, ids.length, rand)
    .map((cell) => ({ cell, tie: rand() }))
    .sort((a, b) => b.cell.cols * b.cell.rows - a.cell.cols * a.cell.rows || a.tie - b.tie)
    .map((entry) => entry.cell);
  const byWeight = ids
    .map((id, order) => ({ id, order }))
    .sort((a, b) => (WEIGHT[b.id] ?? 1) - (WEIGHT[a.id] ?? 1) || a.order - b.order);
  const cellOf = new Map<SlideId, Cell>();
  byWeight.forEach((entry, i) => cellOf.set(entry.id, cells[i]));

  const accentSlide = ACCENT_PRIORITY.find((id) => ids.includes(id)) ?? ids[0];

  const tiles = ids.map((slide): PieceTile => {
    const cell = cellOf.get(slide)!;
    const box: Box = {
      x: cell.col + TILE_PADDING,
      y: cell.row + TILE_PADDING,
      w: cell.cols - 2 * TILE_PADDING,
      h: cell.rows - 2 * TILE_PADDING,
    };
    const glyph = GLYPHS[slide] ?? fallbackGlyph;
    const drawn = glyph(summary, box, rand);
    const shapes = drawn.shapes.length > 0 ? drawn.shapes : fallbackGlyph(summary, box, rand).shapes;
    if (slide === accentSlide) {
      const index = Math.min(drawn.accent ?? 0, shapes.length - 1);
      const chosen = shapes[index];
      if (isSmallMark(chosen)) shapes[index] = { ...chosen, tone: "accent" };
      // A large shape would turn the accent into a block of colour, so it gets a small square at its centre instead.
      else shapes.push(accentStamp(chosen));
    }
    return { ...cell, slide, label: LABELS[slide], shapes: shapes.map(rounded) };
  });

  return { version: 1, grid: PIECE_GRID, tiles };
}

/** The largest a shape can be and still read as a mark rather than a block: thin, or small all round. */
const ACCENT_MAX_THICKNESS = 0.26;
const ACCENT_MAX_AREA = 0.1;
const ACCENT_STAMP = 0.2;

function extent(shape: PieceShape): { cx: number; cy: number; w: number; h: number } {
  if (shape.kind === "rect") return { cx: shape.x + shape.w / 2, cy: shape.y + shape.h / 2, w: shape.w, h: shape.h };
  if (shape.kind === "circle") return { cx: shape.cx, cy: shape.cy, w: shape.r * 2, h: shape.r * 2 };
  return { cx: (shape.x1 + shape.x2) / 2, cy: (shape.y1 + shape.y2) / 2, w: Math.abs(shape.x2 - shape.x1), h: Math.abs(shape.y2 - shape.y1) };
}

function isSmallMark(shape: PieceShape): boolean {
  if (shape.kind === "line") return true;
  const { w, h } = extent(shape);
  return Math.min(w, h) <= ACCENT_MAX_THICKNESS || w * h <= ACCENT_MAX_AREA;
}

function accentStamp(on: PieceShape): PieceShape {
  const { cx, cy, w, h } = extent(on);
  const side = Math.min(ACCENT_STAMP, Math.min(w, h) * 0.6);
  return { kind: "rect", x: cx - side / 2, y: cy - side / 2, w: side, h: side, tone: "accent", fill: true };
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Three decimals is far finer than a pixel at any size the piece is drawn, and keeps a stored card small. */
function rounded(shape: PieceShape): PieceShape {
  if (shape.kind === "rect") return { ...shape, x: r3(shape.x), y: r3(shape.y), w: r3(shape.w), h: r3(shape.h) };
  if (shape.kind === "circle") return { ...shape, cx: r3(shape.cx), cy: r3(shape.cy), r: r3(shape.r) };
  return { ...shape, x1: r3(shape.x1), y1: r3(shape.y1), x2: r3(shape.x2), y2: r3(shape.y2) };
}

/** How many tiles are in place once the given slide has played. */
export function tilesRevealedAt(piece: Piece, slide: SlideId): number {
  if (slide === "opener") return 0;
  if (slide === "finale") return piece.tiles.length;
  const index = piece.tiles.findIndex((tile) => tile.slide === slide);
  if (index !== -1) return index + 1;
  // A slide without a tile: everything before it in the story is in place.
  const position = SLIDE_ORDER.indexOf(slide);
  return piece.tiles.filter((tile) => SLIDE_ORDER.indexOf(tile.slide) < position).length;
}

export function tileFor(piece: Piece, slide: SlideId): PieceTile | null {
  return piece.tiles.find((tile) => tile.slide === slide) ?? null;
}
