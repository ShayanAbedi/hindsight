import { describe, expect, it } from "vitest";
import type { RecapStats } from "@/lib/contracts";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import { getDemoInput, getDemoSummary } from "@/lib/demo";
import { buildRoastInput, tickersIn } from "./input";

function stats(summary: typeof SAMPLE_TRADER): RecapStats {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { roast, rank, ...rest } = summary;
  return rest;
}

/** Every dollar figure a summary holds: the PRIVATE fields. */
function privateFigures(s: RecapStats): number[] {
  return [s.biggestBuy?.amount, s.dividends?.total, s.fees?.total].filter((n): n is number => typeof n === "number");
}

function containsFigure(json: string, figure: number): boolean {
  // Exact forms only: rounded forms can collide with real counts (26.65 rounds to 27 tickers).
  // The next test uses figures no count could match to cover rounding.
  const forms = new Set([String(figure), figure.toFixed(2)]);
  return [...forms].some((form) => new RegExp(`(^|[^\\d.])${form.replace(".", "\\.")}([^\\d]|$)`).test(json));
}

describe("buildRoastInput", () => {
  it.each([
    ["trader", SAMPLE_TRADER],
    ["holder", SAMPLE_HOLDER],
  ])("never includes a private dollar figure for the sample %s", (_name, summary) => {
    const s = stats(summary);
    const json = JSON.stringify(buildRoastInput(s));
    expect(privateFigures(s).length).toBeGreaterThan(0);
    for (const figure of privateFigures(s)) expect(containsFigure(json, figure)).toBe(false);
    expect(json).not.toMatch(/amount|total"|currency|USD|\$/i);
  });

  it("stays clean when private figures are unusual numbers", () => {
    const s = stats(SAMPLE_TRADER);
    const marked: RecapStats = {
      ...s,
      biggestBuy: { ...s.biggestBuy!, amount: 987654.32 },
      dividends: { ...s.dividends!, total: 13579.11 },
      fees: { ...s.fees!, total: 24680.99 },
    };
    const json = JSON.stringify(buildRoastInput(marked));
    for (const n of ["987654", "13579", "24680"]) expect(json).not.toContain(n);
  });

  it("includes counts, percentages, month names, tickers and the archetype", () => {
    const input = buildRoastInput(stats(SAMPLE_TRADER));
    expect(input.archetype).toBe("The Knife Catcher");
    expect(input.trades).toMatchObject({ count: 212, buys: 139, sells: 73, tickers: 27 });
    expect(input.busiestMonth).toEqual({ month: "November", trades: 41 });
    expect(input.topTickers[0]).toEqual({ ticker: "NVDA", trades: 68, sharePct: 32 });
    expect(input.options?.callsPct).toBe(82);
    expect(input.worstDayNov5).toMatchObject({ did: "bought", buys: 7 });
    expect(input.biggestBuy).toEqual({ ticker: "NVDA", month: "November" });
    expect(input.dividends).toEqual({ payments: 9, payers: 3, months: 6, everyNDays: 37, topPayer: "VOO" });
  });

  it("describes a holdings recap without trades", () => {
    const input = buildRoastInput(stats(SAMPLE_HOLDER));
    expect(input.mode).toBe("holdings");
    expect(input.trades).toBeNull();
    expect(input.holdings).toEqual({ positions: 1, top: [{ ticker: "VOO", weightPct: 97 }], cashPct: 3 });
    expect(input.heldThroughCorrection).toEqual({ positionsHeld: 1 });
  });
});

describe("buildRoastInput: the new story's facts", () => {
  it("gives the model the six scores, trader age, the worst days and the awards", () => {
    const input = buildRoastInput(stats(SAMPLE_TRADER));
    expect(input.card).toHaveLength(6);
    expect(input.card[0]).toEqual({ line: "Activity", score: 88, fact: "212 trades on 96 days" });
    expect(input.card.find((c) => c.line === "Nerve")).toEqual({ line: "Nerve", score: 81, fact: "bought on 3 of the 5 worst days" });
    expect(input.traderAge).toEqual({ age: 24, basedOn: ["212 trades", "typical hold of 11 days", "18% of trades in options"] });
    expect(input.worstDays?.days[0]).toEqual({ date: "November 5", did: "bought" });
    expect(input.worstDays).toMatchObject({ bought: 3, sold: 0, satOut: 2 });
    expect(input.awards[0]).toEqual({ title: "Fastest Exit", detail: "AMD, sold one day after buying" });
  });

  it("lets the roast name tickers that appear only in card facts or awards", () => {
    const input = buildRoastInput(stats(SAMPLE_TRADER));
    expect(tickersIn(input).has("AMD")).toBe(true);
    expect(tickersIn(input).has("NVDA")).toBe(true);
  });

  it("holder: sat out every worst day, one-fund awards", () => {
    const input = buildRoastInput(stats(SAMPLE_HOLDER));
    expect(input.worstDays?.days.every((d) => d.did === "sat out")).toBe(true);
    expect(input.awards.map((a) => a.title)).toEqual(["Never Sold", "One and Done"]);
    expect(input.card.find((c) => c.line === "Patience")?.fact).toBe("held all year");
  });

  it.each(["trader", "holder"] as const)("no dollar amount reaches the model from the engine's own %s summary", (persona) => {
    const summary = getDemoSummary(persona);
    const s = stats(summary);
    const json = JSON.stringify(buildRoastInput(s));
    for (const figure of privateFigures(s)) expect(containsFigure(json, figure)).toBe(false);
    for (const h of getDemoInput(persona).positions) if (h.marketValue != null) expect(containsFigure(json, h.marketValue)).toBe(false);
    expect(json).not.toMatch(/amount|total"|currency|USD|\$/i);
  });
});
