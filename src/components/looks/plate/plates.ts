import type { SlideId } from "@/lib/contracts";

/**
 * Blue plates. Most of the story is printed on cream with the headline figure
 * in blue. A blue plate turns that round, a blue ground with cream type, and
 * is kept for the turns of the story: the lead-in that opens each chapter,
 * and the whole finale. `tokens.css` holds the colours.
 */

type Chapter = "open" | "trades" | "days" | "shape" | "finale";

/** The chapter each slide belongs to: what you own, how you traded, the year's big days, the shape of your year, the card. */
const CHAPTER: Record<SlideId, Chapter> = {
  opener: "open",
  holdings: "open",
  "etf-lookthrough": "open",
  allocation: "open",
  "trade-count": "trades",
  "ticker-race": "trades",
  "top-ticker": "trades",
  "holding-time": "trades",
  options: "trades",
  "worst-days": "days",
  listings: "days",
  "held-through": "days",
  clock: "shape",
  halves: "shape",
  awards: "shape",
  "trader-age": "shape",
  finale: "finale",
};

/** True when `id` is the first slide of its chapter in this deck. A recap plays only the slides it has data for, so the first one varies. */
export function opensChapter(deck: readonly SlideId[], id: SlideId): boolean {
  const i = deck.indexOf(id);
  if (i < 0) return false;
  return i === 0 || CHAPTER[deck[i - 1]] !== CHAPTER[id];
}

/** The plate a slide is printed on right now: blue, or null for cream. `leading` is true while its lead-in plays. */
export function plateFor(deck: readonly SlideId[], id: SlideId, leading: boolean): "blue" | null {
  if (id === "finale") return "blue";
  return leading && opensChapter(deck, id) ? "blue" : null;
}
