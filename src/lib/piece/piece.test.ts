import { describe, expect, it } from "vitest";
import { SLIDE_ORDER, type RecapSummary, type SlideId } from "@/lib/contracts";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import { getDemoSummary } from "@/lib/demo";
import { PIECE_GRID, buildPiece, pieceSlides, tilesRevealedAt, type Piece, type PieceShape } from "./index";
import { splitGrid } from "./layout";
import { mulberry32 } from "./random";
import { pieceDataUrl, pieceSvg } from "./svg";

const PALETTE = { ink: "#111111", soft: "#999999", accent: "#ff5a1f", rule: "#dddddd" };

function coverage(piece: Piece): number[][] {
  const grid = Array.from({ length: PIECE_GRID }, () => Array<number>(PIECE_GRID).fill(0));
  for (const tile of piece.tiles) {
    for (let r = tile.row; r < tile.row + tile.rows; r++) for (let c = tile.col; c < tile.col + tile.cols; c++) grid[r][c]++;
  }
  return grid;
}

function bounds(shape: PieceShape): { x1: number; y1: number; x2: number; y2: number } {
  if (shape.kind === "rect") return { x1: shape.x, y1: shape.y, x2: shape.x + shape.w, y2: shape.y + shape.h };
  if (shape.kind === "circle") return { x1: shape.cx - shape.r, y1: shape.cy - shape.r, x2: shape.cx + shape.r, y2: shape.cy + shape.r };
  return { x1: Math.min(shape.x1, shape.x2), y1: Math.min(shape.y1, shape.y2), x2: Math.max(shape.x1, shape.x2), y2: Math.max(shape.y1, shape.y2) };
}

const SUMMARIES: [string, RecapSummary][] = [
  ["sample trader", SAMPLE_TRADER],
  ["sample holder", SAMPLE_HOLDER],
  ["demo trader", getDemoSummary("trader")],
  ["demo holder", getDemoSummary("holder")],
];

describe("splitGrid", () => {
  it("covers the grid exactly, for every tile count a recap can have", () => {
    for (let count = 1; count <= 16; count++) {
      for (let seed = 1; seed <= 25; seed++) {
        const cells = splitGrid(PIECE_GRID, count, mulberry32(seed));
        expect(cells).toHaveLength(count);
        const piece = { version: 1, grid: PIECE_GRID, tiles: cells.map((c) => ({ ...c, slide: "finale", label: "", shapes: [] })) } as Piece;
        expect(coverage(piece).flat().every((n) => n === 1)).toBe(true);
      }
    }
  });
});

describe.each(SUMMARIES)("buildPiece: %s", (_name, summary) => {
  const piece = buildPiece(summary);

  it("has one tile per story slide, in story order", () => {
    expect(piece.tiles.map((t) => t.slide)).toEqual(pieceSlides(summary));
    const order = piece.tiles.map((t) => SLIDE_ORDER.indexOf(t.slide));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("tiles the grid with no gaps or overlaps", () => {
    expect(coverage(piece).flat().every((n) => n === 1)).toBe(true);
  });

  it("is the same every time", () => {
    expect(buildPiece(summary)).toEqual(piece);
    expect(buildPiece(structuredClone(summary))).toEqual(piece);
  });

  it("draws something in every tile, inside that tile", () => {
    for (const tile of piece.tiles) {
      expect(tile.shapes.length).toBeGreaterThan(0);
      for (const shape of tile.shapes) {
        const b = bounds(shape);
        for (const value of Object.values(b)) expect(Number.isFinite(value)).toBe(true);
        expect(b.x1).toBeGreaterThanOrEqual(tile.col - 1e-3);
        expect(b.y1).toBeGreaterThanOrEqual(tile.row - 1e-3);
        expect(b.x2).toBeLessThanOrEqual(tile.col + tile.cols + 1e-3);
        expect(b.y2).toBeLessThanOrEqual(tile.row + tile.rows + 1e-3);
      }
    }
  });

  it("carries exactly one accent mark", () => {
    const accents = piece.tiles.flatMap((t) => t.shapes).filter((s) => s.tone === "accent");
    expect(accents).toHaveLength(1);
  });

  it("keeps the accent a small mark, never a block of colour", () => {
    const accent = piece.tiles.flatMap((t) => t.shapes).find((s) => s.tone === "accent")!;
    const b = bounds(accent);
    const w = b.x2 - b.x1;
    const h = b.y2 - b.y1;
    expect(Math.min(w, h) <= 0.26 || w * h <= 0.1).toBe(true);
  });

  it("reveals no tiles on the opener and all of them on the finale", () => {
    expect(tilesRevealedAt(piece, "opener")).toBe(0);
    expect(tilesRevealedAt(piece, "finale")).toBe(piece.tiles.length);
    piece.tiles.forEach((tile, i) => expect(tilesRevealedAt(piece, tile.slide)).toBe(i + 1));
  });

  it("renders to an SVG document and a data URL", () => {
    const svg = pieceSvg(piece, PALETTE);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain(PALETTE.accent);
    expect(svg).not.toContain("NaN");
    expect(pieceSvg(piece, PALETTE, { upTo: 0 })).not.toContain(PALETTE.ink);
    expect(pieceDataUrl(piece, PALETTE).startsWith("data:image/svg+xml;utf8,")).toBe(true);
  });
});

describe("buildPiece: one person against another", () => {
  it("gives different people different pieces", () => {
    const pieces = SUMMARIES.map(([, s]) => JSON.stringify(buildPiece(s)));
    expect(new Set(pieces).size).toBe(pieces.length);
  });

  it("changes when a single number changes", () => {
    const changed = structuredClone(SAMPLE_TRADER);
    changed.tradeCount!.trades += 1;
    changed.tradeCount!.buys += 1;
    expect(buildPiece(changed)).not.toEqual(buildPiece(SAMPLE_TRADER));
  });

  it("never reads a private dollar figure", () => {
    const repriced = structuredClone(SAMPLE_TRADER);
    repriced.biggestBuy!.amount *= 7;
    repriced.dividends!.total *= 7;
    repriced.fees!.total *= 7;
    expect(buildPiece(repriced)).toEqual(buildPiece(SAMPLE_TRADER));
  });

  it("still makes a piece when no slide has anything to show", () => {
    const empty: RecapSummary = { ...SAMPLE_HOLDER, slides: ["opener", "finale"] };
    const piece = buildPiece(empty);
    expect(piece.tiles).toHaveLength(1);
    expect(coverage(piece).flat().every((n) => n === 1)).toBe(true);
    expect(piece.tiles[0].shapes.filter((s) => s.tone === "accent")).toHaveLength(1);
  });

  it("handles the largest recap: every slide at once", () => {
    const full: RecapSummary = {
      ...SAMPLE_TRADER,
      slides: [...SLIDE_ORDER] as SlideId[],
      lookthrough: { symbol: "VOO", companies: 500 },
      allocation: { slices: [{ kind: "etf", weightPct: 60 }, { kind: "stock", weightPct: 36 }, { kind: "cash", weightPct: 4 }] },
      autopilot: { symbol: "VOO", buys: 11, cadence: "monthly", typicalDayOfMonth: 15 },
      heldThrough: { sells: 0, positionsHeld: 4 },
    };
    const piece = buildPiece(full);
    expect(piece.tiles).toHaveLength(SLIDE_ORDER.length - 2);
    expect(coverage(piece).flat().every((n) => n === 1)).toBe(true);
    for (const tile of piece.tiles) expect(tile.shapes.length).toBeGreaterThan(0);
  });
});
