import { describe, expect, it } from "vitest";
import { SLIDE_ORDER, type RecapSummary, type SlideId } from "@/lib/contracts";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import { getDemoSummary } from "@/lib/demo";
import { playableSlides } from "@/components/slides/format";
import { LEAD_LINE_MS, leadInLine, leadInMs, type LeadInState } from "@/components/player/leadin";
import { LEAD_INS, LEAD_IN_MAX_CHARS, leadInFor } from "./leadins";
import { platePlayer } from "./player";

const PEOPLE: [string, RecapSummary][] = [
  ["sample trader", SAMPLE_TRADER],
  ["sample holder", SAMPLE_HOLDER],
  ["demo trader", getDemoSummary("trader")],
  ["demo holder", getDemoSummary("holder")],
];

/** Slides that carry the weight of the story get a third line. */
const BIG: SlideId[] = ["trade-count", "worst-days", "trader-age", "finale"];

const allLines = (summary: RecapSummary) => SLIDE_ORDER.flatMap((id) => leadInFor(id, summary).map((line) => ({ id, line })));

describe("lead-in copy", () => {
  it("has lines for every slide", () => {
    expect(Object.keys(LEAD_INS).sort()).toEqual([...SLIDE_ORDER].sort());
  });

  it.each(PEOPLE)("gives the %s two lines a slide, three on the big ones", (_, summary) => {
    for (const id of SLIDE_ORDER) {
      const lines = leadInFor(id, summary);
      const want = BIG.includes(id) && (id !== "finale" || summary.card) ? 3 : 2;
      expect(lines, id).toHaveLength(want);
    }
  });

  it.each(PEOPLE)("keeps every line for the %s short, plain and free of spoilers", (_, summary) => {
    for (const { id, line } of allLines(summary)) {
      expect(line.length, `${id}: "${line}"`).toBeLessThanOrEqual(LEAD_IN_MAX_CHARS);
      expect(line.trim(), id).toBe(line);
      expect(line.length, id).toBeGreaterThan(0);
      // No figure, no dollar sign, no ticker: the reveal belongs to the slide.
      expect(line, id).not.toMatch(/\d/);
      expect(line, id).not.toContain("$");
      expect(line, id).not.toMatch(/\b[A-Z]{3,5}\b/);
      expect(line, id).not.toMatch(/wrapped/i);
      expect(line, id).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it.each(PEOPLE)("reads as sentences for the %s: a line may run on into the next, the last one ends", (_, summary) => {
    for (const id of SLIDE_ORDER) {
      const lines = leadInFor(id, summary);
      lines.forEach((line, i) => {
        const runsOn = i > 0 && !/[.?]$/.test(lines[i - 1]);
        expect(/^[A-Z]/.test(line), `${id}: "${line}"`).toBe(!runsOn);
        expect(line, id).toMatch(i === lines.length - 1 ? /[.?]$/ : /[.?,a-z]$/);
      });
    }
  });

  it("never tells a person with no trades that they traded", () => {
    for (const summary of [SAMPLE_HOLDER, getDemoSummary("holder")]) {
      expect(summary.tradeCount).toBeNull();
      for (const id of playableSlides(summary)) {
        for (const line of leadInFor(id, summary)) {
          expect(line, id).not.toMatch(/\btrade[sd]?\b|\bbuy\b|\bbought\b|\bsell\b|\bplayed\b/i);
        }
      }
    }
  });

  it("sets up the guess only when the opener asks it", () => {
    expect(leadInFor("opener", SAMPLE_TRADER)[1]).toMatch(/question/);
    expect(leadInFor("opener", SAMPLE_HOLDER).join(" ")).not.toMatch(/question/);
    expect(leadInFor("opener", { ...SAMPLE_TRADER, guess: null }).join(" ")).not.toMatch(/question/);
  });

  it("does not call a short history a year", () => {
    const since = { ...SAMPLE_TRADER, coverage: { ...SAMPLE_TRADER.coverage, start: "2026-09-01", fullYear: false, showSince: true } };
    expect(leadInFor("opener", since).join(" ")).not.toMatch(/one year/i);
    expect(leadInFor("opener", SAMPLE_TRADER)[0]).toBe("One year in the market.");
  });

  it("matches its counts to the person's data", () => {
    // Worst days: the number named is the number of days on the slide.
    expect(leadInFor("worst-days", SAMPLE_TRADER)[0]).toBe("The market had five ugly days.");
    const oneDay = { ...SAMPLE_TRADER, worstDays: { ...SAMPLE_TRADER.worstDays!, days: SAMPLE_TRADER.worstDays!.days.slice(0, 1) } };
    expect(leadInFor("worst-days", oneDay)).toEqual(["The market had one ugly day.", "Really ugly.", "Here's what you did."]);
    // One ticker in the race is a favorite, not favorites.
    const oneTicker = { ...SAMPLE_TRADER, tickerRace: { symbols: ["NVDA"], cumulative: SAMPLE_TRADER.tickerRace!.cumulative.map((m) => m.slice(0, 1)) } };
    expect(leadInFor("ticker-race", oneTicker)[0]).toBe("You had a favorite.");
    expect(leadInFor("ticker-race", SAMPLE_TRADER)[0]).toBe("You had favorites.");
    // One listing is "a big name".
    const oneListing = { ...SAMPLE_TRADER, listings: SAMPLE_TRADER.listings!.slice(0, 1) };
    expect(leadInFor("listings", oneListing)[0]).toMatch(/^A big name/);
    expect(leadInFor("listings", SAMPLE_TRADER)[0]).toMatch(/^Big names/);
    // The trader-age line names what the person has.
    expect(leadInFor("trader-age", SAMPLE_TRADER)[1]).toMatch(/trades/);
    expect(leadInFor("trader-age", SAMPLE_HOLDER)[1]).toMatch(/portfolio/);
    // The finale counts the card's own lines, and says nothing of a card when there is none.
    expect(leadInFor("finale", SAMPLE_TRADER)[1]).toBe("Six lines, one card.");
    expect(leadInFor("finale", { ...SAMPLE_TRADER, card: null }).join(" ")).not.toMatch(/card/);
  });
});

describe("lead-in timing", () => {
  const state = (t: number, lines = ["One.", "Two.", "Three."]): LeadInState => ({ lines, t, lineMs: LEAD_LINE_MS, total: leadInMs(lines) });

  it("lasts about a second a line", () => {
    expect(leadInMs(["a", "b"])).toBe(2 * LEAD_LINE_MS);
    expect(leadInMs([])).toBe(0);
  });

  it("shows one line at a time, each replacing the last, then clears", () => {
    expect(leadInLine(state(0))).toMatchObject({ text: "One.", index: 0, last: false, enter: 0, exit: 0 });
    expect(leadInLine(state(LEAD_LINE_MS / 2))).toMatchObject({ text: "One.", enter: 1, exit: 0 });
    expect(leadInLine(state(LEAD_LINE_MS - 1))!.exit).toBeGreaterThan(0.9);
    expect(leadInLine(state(LEAD_LINE_MS))).toMatchObject({ text: "Two.", index: 1, enter: 0 });
    expect(leadInLine(state(LEAD_LINE_MS * 2.5))).toMatchObject({ text: "Three.", last: true, enter: 1, exit: 0 });
    expect(leadInLine(state(LEAD_LINE_MS * 3))).toBeNull();
    expect(leadInLine(null)).toBeNull();
    expect(leadInLine(state(0, []))).toBeNull();
  });
});

describe("run time", () => {
  const runMs = (summary: RecapSummary) =>
    playableSlides(summary).reduce((ms, id) => {
      const def = platePlayer.slides[id];
      return ms + leadInMs(def.leadIn?.(summary) ?? []) + def.duration;
    }, 0);

  it("every slide of the look plays its lead-in from the one table", () => {
    for (const id of SLIDE_ORDER) expect(platePlayer.slides[id].leadIn, id).toBe(LEAD_INS[id]);
  });

  it("keeps the trader's story under 2 min 45 s, lead-ins included", () => {
    expect(runMs(getDemoSummary("trader"))).toBeLessThanOrEqual(165_000);
    expect(runMs(SAMPLE_TRADER)).toBeLessThanOrEqual(165_000);
  });

  it("keeps the holder's story under a minute and a half", () => {
    expect(runMs(getDemoSummary("holder"))).toBeLessThanOrEqual(90_000);
  });

  it("reports the run times", () => {
    const report = Object.fromEntries(PEOPLE.map(([name, s]) => [name, `${playableSlides(s).length} slides, ${(runMs(s) / 1000).toFixed(1)} s`]));
    console.info(report);
    expect(Object.keys(report)).toHaveLength(4);
  });
});
