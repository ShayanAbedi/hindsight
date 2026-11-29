import { SCORE_IDS, SCORE_NAMES, type RecapRank, type RecapSummary, type ScoreId, type SlideId, type TraderCard } from "@/lib/contracts";
import { playableSlides } from "@/components/slides/format";

/**
 * What the Trader Card says, apart from how it is drawn: which line stands
 * where on a slide, which line a finished card marks, and the words for the
 * recap number and the rank. Plain functions, so server and client can call them.
 */

export type LineState = "blank" | "filling" | "filled";

/** "No. 0007" */
export function recapNumber(rank: RecapRank): string {
  return `No. ${String(rank.number).padStart(4, "0")}`;
}

/** "top 10% for Nerve, among 212 recaps", or null when the recap has no standout. */
export function rankLine(rank: RecapRank | null | undefined): string | null {
  if (!rank?.standout) return null;
  return `top ${rank.standout.topPct}% for ${SCORE_NAMES[rank.standout.score]}, among ${rank.of.toLocaleString("en-US")} recaps`;
}

/** The line a finished card marks: the score the person ranks best on, or failing that their highest. */
export function bestLine(card: TraderCard, rank?: RecapRank | null): ScoreId {
  if (rank?.standout) return rank.standout.score;
  return card.lines.reduce((best, line) => (line.score > best.score ? line : best), card.lines[0]).id;
}

/**
 * Where each line stands on a given slide. A line fills on the slide that
 * explains it; a line whose slide is not in this recap fills at the finale.
 */
export function cardStates(summary: RecapSummary, slideId: SlideId): Record<ScoreId, LineState> {
  const slides = playableSlides(summary);
  const here = slides.indexOf(slideId);
  const last = slides.length - 1;
  const states = {} as Record<ScoreId, LineState>;
  for (const id of SCORE_IDS) states[id] = "blank";
  for (const line of summary.card?.lines ?? []) {
    const listed = slides.indexOf(line.slide);
    const when = listed === -1 ? last : listed;
    states[line.id] = when < here ? "filled" : when === here ? "filling" : "blank";
  }
  return states;
}

/** The lines a slide fills, in card order. */
export function linesFilledBy(summary: RecapSummary, slideId: SlideId) {
  const states = cardStates(summary, slideId);
  return (summary.card?.lines ?? []).filter((line) => states[line.id] === "filling");
}
