import { describe, expect, it } from "vitest";
import { SCORE_IDS, validateSummary } from "@/lib/contracts";
import { computeRecap } from "@/lib/stats";
import { getDemoInput, getDemoSummary } from "./index";

/** Ids from the first build that no longer exist; a summary must never list them. */
const LEGACY: string[] = ["year-picture", "top-tickers", "couldnt-quit", "biggest-buy", "nov5", "nov23", "autopilot", "dividends", "fees"];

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

  it("tells the whole new story and no legacy slide", () => {
    expect(s.slides).toEqual([
      "opener",
      "holdings",
      "trade-count",
      "ticker-race",
      "top-ticker",
      "holding-time",
      "options",
      "worst-days",
      "listings",
      "clock",
      "halves",
      "awards",
      "trader-age",
      "finale",
    ]);
    for (const id of LEGACY) expect(s.slides).not.toContain(id);
    expect(s.guess!.options[s.guess!.answerIndex]).toBe(s.tradeCount!.trades);
    expect(s.worstDays?.quiz).toEqual({ said: "held", matches: false });
    expect(s.worstDays?.bought).toBeGreaterThanOrEqual(3);
    expect(s.listings?.map((l) => [l.symbol, l.tradedOnListingDay, l.quiz?.matches])).toEqual([
      ["SPCX", true, true],
      ["ANT", true, true],
    ]);
    expect(s.clock?.hours).not.toBeNull();
    expect(s.awards!.length).toBeGreaterThanOrEqual(2);
  });

  it("fills every card line on the slide that explains it", () => {
    expect(s.card!.lines.map((l) => l.id)).toEqual([...SCORE_IDS]);
    for (const line of s.card!.lines) expect(s.slides).toContain(line.slide);
    expect(s.card!.lines.find((l) => l.id === "nerve")!.score).toBeGreaterThanOrEqual(75);
  });

  it("carries a fixed sample rank on its best score", () => {
    const best = s.card!.lines.reduce((a, b) => (b.score > a.score ? b : a));
    expect(s.rank).toEqual({ number: 7, of: 212, standout: { score: best.id, topPct: 10 } });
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
    expect(s.slides).toEqual(["opener", "holdings", "etf-lookthrough", "allocation", "worst-days", "held-through", "awards", "trader-age", "finale"]);
    expect(s.lookthrough).toEqual({ symbol: "VOO", companies: 500 });
    expect(s.holdings?.biggest).toEqual({ symbol: "VOO", weightPct: 97 });
    expect(s.worstDays?.satOut).toBe(5);
    expect(s.archetype.id).toBe("diamond-hands");
  });

  it("gets a calm card, an old trader age and a sample rank on patience", () => {
    const card = Object.fromEntries(s.card!.lines.map((l) => [l.id, l]));
    expect(card.patience.score).toBe(99);
    expect(card.activity.score).toBe(0);
    for (const line of s.card!.lines) expect(s.slides).toContain(line.slide);
    expect(s.traderAge!.age).toBeGreaterThan(65);
    expect(s.rank).toEqual({ number: 8, of: 212, standout: { score: "patience", topPct: 5 } });
  });
});
