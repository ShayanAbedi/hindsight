import { describe, expect, it } from "vitest";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "./fixtures";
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
    const broken = { ...SAMPLE_HOLDER, dividends: null };
    expect(validateSummary(broken)).toContain('slide "dividends" is listed but "dividends" is null');
  });
});
