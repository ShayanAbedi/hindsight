import type { RecapSummary, SlideId } from "@/lib/contracts";
import type { PieceShape, PieceTone } from "./index";

/** The area inside a tile a glyph may draw in, in grid units. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Drawn {
  shapes: PieceShape[];
  /** Index of the shape that takes the accent if this tile is chosen to carry it. */
  accent?: number;
}

export type Glyph = (summary: RecapSummary, box: Box, rand: () => number) => Drawn;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const rect = (x: number, y: number, w: number, h: number, tone: PieceTone = "ink", fill = true): PieceShape => ({ kind: "rect", x, y, w, h, tone, fill });
const circle = (cx: number, cy: number, r: number, tone: PieceTone = "ink", fill = true): PieceShape => ({ kind: "circle", cx, cy, r, tone, fill });
const line = (x1: number, y1: number, x2: number, y2: number, tone: PieceTone = "ink"): PieceShape => ({ kind: "line", x1, y1, x2, y2, tone });

/** Places `count` points on an even grid that fills the box, row by row. */
function dotGrid(box: Box, count: number, pitch: number): { points: { x: number; y: number }[]; radius: number; per: number } {
  const cols = Math.max(1, Math.floor(box.w / pitch));
  const rows = Math.max(1, Math.floor(box.h / pitch));
  const capacity = cols * rows;
  const per = Math.max(1, Math.ceil(count / capacity));
  const shown = clamp(Math.ceil(count / per), 0, capacity);
  const usedRows = Math.max(1, Math.ceil(shown / cols));
  const stepX = box.w / cols;
  const stepY = box.h / rows;
  const offsetY = box.y + (box.h - usedRows * stepY) / 2;
  const points = Array.from({ length: shown }, (_, i) => ({
    x: box.x + stepX * ((i % cols) + 0.5),
    y: offsetY + stepY * (Math.floor(i / cols) + 0.5),
  }));
  return { points, radius: Math.min(stepX, stepY) * 0.32, per };
}

/** One dot per trade (or per few trades): filled for buys, open for sells. */
const tradeCount: Glyph = (s, box) => {
  const t = s.tradeCount!;
  const { points, radius } = dotGrid(box, t.trades, 0.24);
  const filled = t.trades > 0 ? Math.round((points.length * t.buys) / t.trades) : 0;
  return { shapes: points.map((p, i) => circle(p.x, p.y, radius, "ink", i < filled)) };
};

/** Twelve bars, January to December, as tall as each month was busy. */
const yearPicture: Glyph = (s, box) => {
  const months = s.yearPicture!.monthlyTrades;
  const max = Math.max(1, ...months);
  const step = box.w / 12;
  const shapes: PieceShape[] = [line(box.x, box.y + box.h, box.x + box.w, box.y + box.h, "soft")];
  let accent = 0;
  months.slice(0, 12).forEach((count, month) => {
    if (count <= 0) return;
    const height = Math.max(0.05, (box.h * count) / max);
    if (month === s.yearPicture!.busiestMonth.month) accent = shapes.length;
    shapes.push(rect(box.x + step * month + step * 0.2, box.y + box.h - height, step * 0.6, height));
  });
  return { shapes, accent };
};

/** The top holdings side by side, each as wide as its weight. */
const holdings: Glyph = (s, box) => {
  const top = s.holdings!.top.slice(0, 5);
  if (top.length === 0) return { shapes: [rect(box.x, box.y, box.w, box.h, "ink", false)] };
  const gap = 0.06;
  const total = top.reduce((sum, t) => sum + Math.max(t.weightPct, 1), 0);
  const usable = box.w - gap * (top.length - 1);
  let x = box.x;
  const shapes = top.map((t, i) => {
    const w = Math.max(0.05, (usable * Math.max(t.weightPct, 1)) / total);
    const shape = rect(x, box.y, w, box.h, i === 0 ? "ink" : "soft", i % 2 === 0);
    x += w + gap;
    return shape;
  });
  return { shapes, accent: 0 };
};

/** Horizontal bands, one per asset type, as tall as its share. */
const allocation: Glyph = (s, box) => {
  const slices = s.allocation!.slices.filter((slice) => slice.weightPct > 0).slice(0, 6);
  if (slices.length === 0) return { shapes: [] };
  const gap = 0.06;
  const total = slices.reduce((sum, slice) => sum + slice.weightPct, 0);
  const usable = box.h - gap * (slices.length - 1);
  let y = box.y;
  return {
    shapes: slices.map((slice, i) => {
      const h = Math.max(0.05, (usable * slice.weightPct) / total);
      const shape = rect(box.x, y, box.w, h, i === 0 ? "ink" : "soft", i % 2 === 0);
      y += h + gap;
      return shape;
    }),
  };
};

/** A field of small dots for the companies inside one fund, with one of them picked out. */
const lookthrough: Glyph = (s, box, rand) => {
  const { points, radius } = dotGrid(box, s.lookthrough!.companies, 0.15);
  const picked = Math.floor(rand() * points.length);
  return { shapes: points.map((p, i) => circle(p.x, p.y, radius * 0.8, i === picked ? "ink" : "soft", true)) };
};

/** Up to five bars, longest first, for the most-traded tickers. */
const topTickers: Glyph = (s, box) => {
  const top = s.topTickers!.slice(0, 5);
  const max = Math.max(1, ...top.map((t) => t.trades));
  const step = box.h / Math.max(top.length, 1);
  return {
    shapes: top.map((t, i) => rect(box.x, box.y + step * i + step * 0.2, Math.max(0.08, (box.w * t.trades) / max), step * 0.6, i === 0 ? "ink" : "soft")),
  };
};

/** One ring per round trip in and out of the same ticker. */
const couldntQuit: Glyph = (s, box) => {
  const rings = clamp(s.couldntQuit!.roundTrips, 1, 6);
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const outer = Math.min(box.w, box.h) / 2;
  const shapes = Array.from({ length: rings }, (_, i) => circle(cx, cy, (outer * (rings - i)) / rings, "ink", false));
  if (s.couldntQuit!.fastestFlip?.days === 0) shapes.push(circle(cx, cy, outer / (rings * 3), "ink", true));
  return { shapes };
};

/** One solid square. */
const biggestBuy: Glyph = (_s, box) => {
  const side = Math.min(box.w, box.h) * 0.72;
  return { shapes: [rect(box.x + (box.w - side) / 2, box.y + (box.h - side) / 2, side, side)] };
};

/** Calls solid, puts in outline, each as wide as its share. */
const options: Glyph = (s, box) => {
  const o = s.options!;
  const gap = 0.08;
  const total = Math.max(1, o.callsPct + o.putsPct);
  const callsW = clamp(((box.w - gap) * o.callsPct) / total, 0.05, box.w - gap - 0.05);
  return {
    shapes: [rect(box.x, box.y, callsW, box.h, "ink", true), rect(box.x + callsW + gap, box.y, box.w - gap - callsW, box.h, "ink", false)],
  };
};

/** A level line and a mark: above it for a buy, below for a sell, on it for a day of doing nothing. */
function bigDay(action: "bought" | "sold" | "both" | "nothing", box: Box, round: boolean): Drawn {
  const midY = box.y + box.h / 2;
  const side = Math.min(box.w, box.h) * 0.3;
  const cx = box.x + box.w / 2;
  const mark = (centreY: number, fill: boolean) =>
    round ? circle(cx, centreY, side / 2, "ink", fill) : rect(cx - side / 2, centreY - side / 2, side, side, "ink", fill);
  const above = midY - side * 0.85;
  const below = midY + side * 0.85;
  const shapes: PieceShape[] = [line(box.x, midY, box.x + box.w, midY, "soft")];
  if (action === "nothing") shapes.push(mark(midY, true));
  if (action === "bought" || action === "both") shapes.push(mark(above, true));
  if (action === "sold" || action === "both") shapes.push(mark(below, action === "sold"));
  return { shapes, accent: 1 };
}

const nov5: Glyph = (s, box) => bigDay(s.nov5!.action, box, false);
const nov23: Glyph = (s, box) => bigDay(s.nov23!.action, box, true);

/** One circle per new listing: solid if they were there on day one, open if not. */
const listings: Glyph = (s, box) => {
  const items = s.listings!.slice(0, 2);
  const step = box.w / Math.max(items.length, 1);
  const r = Math.min(step, box.h) * 0.36;
  return { shapes: items.map((item, i) => circle(box.x + step * (i + 0.5), box.y + box.h / 2, r, "ink", item.tradedOnListingDay)) };
};

/** Evenly spaced ticks, one per recurring buy. */
const autopilot: Glyph = (s, box) => {
  const ticks = clamp(s.autopilot!.buys, 3, 14);
  const step = box.w / ticks;
  const top = box.y + box.h * 0.2;
  const bottom = box.y + box.h * 0.8;
  return { shapes: Array.from({ length: ticks }, (_, i) => line(box.x + step * (i + 0.5), top, box.x + step * (i + 0.5), bottom)) };
};

/** One unbroken line. */
const heldThrough: Glyph = (_s, box) => ({
  shapes: [line(box.x, box.y + box.h / 2, box.x + box.w, box.y + box.h / 2)],
});

/** One dot per payment. */
const dividends: Glyph = (s, box) => {
  const { points, radius } = dotGrid(box, clamp(s.dividends!.payments, 1, 48), 0.3);
  return { shapes: points.map((p) => circle(p.x, p.y, radius * 0.7)) };
};

/** A few quiet diagonal strokes. */
const fees: Glyph = (_s, box) => {
  const strokes = 4;
  const run = Math.min(box.w, box.h) * 0.5;
  const step = (box.w - run) / (strokes - 1 || 1);
  return {
    shapes: Array.from({ length: strokes }, (_, i) => {
      const x = box.x + step * i;
      return line(x, box.y + box.h / 2 + run / 2, x + run, box.y + box.h / 2 - run / 2, "soft");
    }),
  };
};

/** A single centred square, for a summary with nothing else to draw. */
export const fallbackGlyph: Glyph = (_s, box) => {
  const side = Math.min(box.w, box.h) * 0.3;
  return { shapes: [rect(box.x + (box.w - side) / 2, box.y + (box.h - side) / 2, side, side)] };
};

export const GLYPHS: Partial<Record<SlideId, Glyph>> = {
  holdings,
  "etf-lookthrough": lookthrough,
  allocation,
  "trade-count": tradeCount,
  "year-picture": yearPicture,
  "top-tickers": topTickers,
  "couldnt-quit": couldntQuit,
  "biggest-buy": biggestBuy,
  options,
  nov5,
  nov23,
  listings,
  autopilot,
  "held-through": heldThrough,
  dividends,
  fees,
};
