import { describe, expect, it } from "vitest";
import { SAMPLE_HOLDER, SAMPLE_TRADER, STORY_HOLDER, STORY_TRADER } from "./fixtures";
import { validateSummary } from "./summary";

describe("contract fixtures", () => {
  it("the sample trader is a consistent trades recap", () => {
    expect(validateSummary(SAMPLE_TRADER)).toEqual([]);
    expect(SAMPLE_TRADER.mode).toBe("trades");
    const monthly = SAMPLE_TRADER.yearPicture!.monthlyTrades;
    expect(monthly.reduce((a, b) => a + b, 0)).toBe(SAMPLE_TRADER.tradeCount!.trades);
  });

  it("the sample holder is a consistent holdings recap", () => {
    expect(validateSummary(SAMPLE_HOLDER)).toEqual([]);
    expect(SAMPLE_HOLDER.mode).toBe("holdings");
  });

  it("flags a slide whose section is missing", () => {
    const broken = { ...SAMPLE_HOLDER, heldThrough: null };
    expect(validateSummary(broken)).toContain('slide "held-through" is listed but "heldThrough" is null');
  });

  it("the new-story fixtures are consistent and every card line names a slide that plays", () => {
    for (const summary of [STORY_TRADER, STORY_HOLDER]) {
      expect(validateSummary(summary)).toEqual([]);
      for (const line of summary.card!.lines) expect(summary.slides).toContain(line.slide);
    }
  });
});
