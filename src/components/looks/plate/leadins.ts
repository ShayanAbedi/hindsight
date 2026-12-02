import type { RecapSummary, SlideId } from "@/lib/contracts";
import { numberWord } from "@/components/slides/format";

/**
 * The lead-in copy for every slide, in one place: the two or three short
 * lines shown one at a time before a slide's content.
 *
 * Rules for a line (`leadins.test.ts` holds them):
 * - It sets the reveal up and never gives it away: no figure, no ticker.
 * - It is true for this person. Where a slide plays in both modes, or its
 *   wording depends on a count, the line is picked from the summary.
 * - It is short: `LEAD_IN_MAX_CHARS` at most, so it sets in two lines.
 * - Second person, dry, plain. Three lines only for the big slides.
 */

export const LEAD_IN_MAX_CHARS = 34;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const LEAD_INS: Record<SlideId, (summary: RecapSummary) => string[]> = {
  opener: (s) => {
    const first = s.coverage.showSince ? "A partial year, but a real one." : "One year in the market.";
    if (s.mode === "trades" && s.guess && s.tradeCount) return [first, "Before the numbers, a question."];
    return [first, s.mode === "trades" ? "Here's how you played it." : "Here's how you sat through it."];
  },

  holdings: () => ["First, what you own.", "As it stands right now."],

  "etf-lookthrough": () => ["One ticker you hold", "is bigger on the inside."],

  allocation: () => ["Stocks, funds, cash.", "Here's how you split it."],

  "trade-count": () => ["You pressed buy. And sell.", "More than once.", "Here's the real count."],

  "ticker-race": (s) =>
    (s.tickerRace?.symbols.length ?? 0) > 1 ? ["You had favorites.", "Watch them fight for first."] : ["You had a favorite.", "Watch it run."],

  "top-ticker": () => ["Out of everything you traded,", "one name kept coming up."],

  "holding-time": () => ["Buying is the easy part.", "Here's how long you held."],

  options: () => ["Shares weren't quite enough.", "You went for contracts."],

  "worst-days": (s) => {
    const n = s.worstDays?.days.length ?? 0;
    if (n <= 1) return ["The market had one ugly day.", "Really ugly.", "Here's what you did."];
    return [`The market had ${numberWord(n)} ugly days.`, "Really ugly.", "Here's what you did on each."];
  },

  listings: (s) => [
    (s.listings?.length ?? 0) === 1 ? "A big name went public this year." : "Big names went public this year.",
    "Were you there on day one?",
  ],

  "held-through": () => ["Stocks slid for six weeks.", "Selling was very tempting."],

  clock: () => ["Your week has a shape.", "One day does the heavy lifting."],

  halves: () => ["Split your year in two.", "See if the halves agree."],

  awards: (s) =>
    (s.awards?.length ?? 0) === 1 ? ["Now, the prize ceremony.", "A very small ceremony."] : ["Now, the prize ceremony.", "A small ceremony."],

  "trader-age": (s) => [
    "Forget your birth certificate.",
    s.mode === "trades" ? "Your trades have an age too." : "Your portfolio has an age too.",
    "Don't take it personally.",
  ],

  finale: (s) => {
    if (!s.card) return ["That was your year.", "One last thing."];
    return ["That was your year.", `${capital(numberWord(s.card.lines.length))} lines, one card.`, "And one name for you."];
  },
};

/** The lead-in lines for one slide of this summary. */
export function leadInFor(slide: SlideId, summary: RecapSummary): string[] {
  return LEAD_INS[slide](summary);
}
