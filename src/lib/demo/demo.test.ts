import { describe, expect, it } from "vitest";
import { validateSummary } from "@/lib/contracts";
import { computeRecap } from "@/lib/stats";
import { getDemoInput, getDemoSummary } from "./index";

describe("demo trader", () => {
  const s = getDemoSummary("trader");

  it("is a consistent trades recap built by the real engine", () => {
    expect(validateSummary(s)).toEqual([]);
    expect(s.mode).toBe("trades");
    expect(s.status).toBe("complete");
    const { roast: _roast, rank: _rank, ...stats } = s;
    void _roast;
    void _rank;
    expect(stats).toEqual(computeRecap(getDemoInput("trader")));
  });

  it("exercises most slides, including quiz receipts", () => {
    for (const slide of [
      "holdings",
      "trade-count",
      "year-picture",
      "top-tickers",
      "couldnt-quit",
      "biggest-buy",
      "options",
      "nov5",
      "nov23",
      "listings",
      "autopilot",
      "dividends",
      "fees",
    ] as const) {
      expect(s.slides).toContain(slide);
    }
    expect(s.nov5?.quiz).toEqual({ said: "held", matches: false });
    expect(s.listings?.map((l) => [l.symbol, l.tradedOnListingDay, l.quiz?.matches])).toEqual([
      ["SPCX", true, true],
      ["ANT", true, true],
    ]);
    expect(s.autopilot).toMatchObject({ symbol: "VOO", cadence: "monthly" });
  });

  it("lands on The IPO Tourist with a matching template roast", () => {
    expect(s.archetype.id).toBe("ipo-tourist");
    expect(s.roast.source).toBe("template");
    expect(s.roast.text).toMatch(/SPCX/);
    expect(s.roast.text).not.toMatch(/\$\d/);
  });

  it("is deterministic and callers cannot mutate the cached copy", () => {
    const again = getDemoSummary("trader");
    expect(again).toEqual(s);
    again.slides.pop();
    expect(getDemoSummary("trader").slides.at(-1)).toBe("finale");
  });
});

describe("demo holder", () => {
  const s = getDemoSummary("holder");

  it("is the one-ETF holdings recap", () => {
    expect(validateSummary(s)).toEqual([]);
    expect(s.mode).toBe("holdings");
    expect(s.slides).toEqual(["opener", "holdings", "etf-lookthrough", "allocation", "nov5", "nov23", "held-through", "dividends", "finale"]);
    expect(s.lookthrough).toEqual({ symbol: "VOO", companies: 500 });
    expect(s.holdings?.biggest).toEqual({ symbol: "VOO", weightPct: 97 });
    expect(s.archetype.id).toBe("diamond-hands");
  });
});
