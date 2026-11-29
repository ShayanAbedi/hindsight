import { describe, expect, it } from "vitest";
import type { RecapSummary } from "@/lib/contracts";
import { SAMPLE_HOLDER, SAMPLE_TRADER, STORY_HOLDER, STORY_TRADER } from "@/lib/contracts/fixtures";
import { coverageLabel, toShareCard } from "./project";

const FIXTURES: [string, RecapSummary][] = [
  ["trader", SAMPLE_TRADER],
  ["holder", SAMPLE_HOLDER],
];

/** Every dollar amount a summary carries, as the strings a leak could show up as. */
function privateFigures(summary: RecapSummary): string[] {
  const amounts = [summary.biggestBuy?.amount, summary.dividends?.total, summary.fees?.total].filter(
    (n): n is number => typeof n === "number" && n > 0,
  );
  return amounts.flatMap((n) => [String(n), String(Math.round(n)), n.toLocaleString("en-US")]);
}

/** The Trader Card's lines carry no amount as written, no currency, and no money-shaped field. */
function expectNoMoney(json: string, summary: RecapSummary) {
  const amounts = [summary.biggestBuy?.amount, summary.dividends?.total, summary.fees?.total].filter((n): n is number => typeof n === "number" && n > 0);
  for (const n of amounts) {
    expect(json).not.toContain(String(n));
    expect(json).not.toContain(n.toLocaleString("en-US"));
  }
  expect(json).not.toMatch(/[$€£]|USD|"(amount|total|currency)"/);
}

it("records the look only when one is given", () => {
  expect(toShareCard(SAMPLE_TRADER, { showDollars: false })).not.toHaveProperty("look");
  expect(toShareCard(SAMPLE_TRADER, { showDollars: false, look: "plate" }).look).toBe("plate");
});

describe("toShareCard", () => {
  it("projects the trader's finale", () => {
    const { card: traderCard, traderAge, rank, ...card } = toShareCard(SAMPLE_TRADER, { showDollars: false });
    expect(traderCard).toEqual(SAMPLE_TRADER.card);
    expect(traderAge).toBe(24);
    expect(rank).toEqual({ number: 7, of: 212, standout: { score: "nerve", topPct: 10 } });
    expect(card).not.toHaveProperty("piece");
    expect(card).toEqual({
      mode: "trades",
      archetype: { id: "knife-catcher", name: "The Knife Catcher", ticker: null },
      roast: SAMPLE_TRADER.roast.text,
      coverageLabel: null,
      trades: 212,
      tickers: ["NVDA", "SPCX", "AMD"],
      busiestMonth: 10,
      monthlyTrades: [14, 9, 22, 18, 11, 25, 13, 16, 12, 19, 41, 12],
      positions: 14,
      dollars: null,
    });
  });

  it("projects the holder from holdings", () => {
    const card = toShareCard(SAMPLE_HOLDER, { showDollars: false });
    expect(card).toMatchObject({
      mode: "holdings",
      trades: null,
      tickers: ["VOO"],
      busiestMonth: null,
      monthlyTrades: null,
      positions: 1,
      dollars: null,
    });
  });

  it("copies the monthly strip rather than sharing the summary's array", () => {
    const card = toShareCard(SAMPLE_TRADER, { showDollars: false });
    expect(card.monthlyTrades).not.toBe(SAMPLE_TRADER.yearPicture!.monthlyTrades);
  });

  it.each(FIXTURES)("carries no private figure for the %s when dollars are off", (_, summary) => {
    const card = toShareCard(summary, { showDollars: false });
    expect(card.dollars).toBeNull();
    // The Trader Card's facts are counts ("27 tickers"), where a rounded amount's digits can turn up
    // by chance, so the digit search covers the rest of the card and the card's lines get their own check.
    const json = JSON.stringify({ ...card, card: undefined });
    for (const figure of privateFigures(summary)) expect(json).not.toContain(figure);
    expect(json).not.toMatch(/"(amount|total|dividendsTotal|biggestBuy|fees)"/);
    expectNoMoney(JSON.stringify(card.card ?? null), summary);
  });

  it.each(FIXTURES)("never carries fees or account details for the %s, even with dollars on", (_, summary) => {
    const json = JSON.stringify({ ...toShareCard(summary, { showDollars: true }), card: undefined });
    if (summary.fees) expect(json).not.toContain(String(summary.fees.total));
    expect(json).not.toMatch(/account|brokerage|notices/i);
  });

  it.each([
    ["trader", STORY_TRADER],
    ["holder", STORY_HOLDER],
  ] as [string, RecapSummary][])("carries the Trader Card, trader age and rank for the %s, and no piece", (_, summary) => {
    const card = toShareCard(summary, { showDollars: false });
    expect(card.card).toEqual(summary.card);
    expect(card.card).not.toBe(summary.card);
    expect(card.card!.lines.map((l) => l.id)).toEqual(["activity", "nerve", "patience", "loyalty", "range", "income"]);
    expect(card.traderAge).toBe(summary.traderAge!.age);
    expect(card.rank).toEqual(summary.rank);
    expect(card.rank).not.toBe(summary.rank);
    expect(card).not.toHaveProperty("piece");
    expectNoMoney(JSON.stringify(card.card), summary);
  });

  it("leaves the Trader Card, trader age and rank off for a summary that has none", () => {
    const card = toShareCard({ ...SAMPLE_TRADER, card: null, traderAge: null, rank: null }, { showDollars: false });
    expect(card).not.toHaveProperty("card");
    expect(card).not.toHaveProperty("traderAge");
    expect(card).not.toHaveProperty("rank");
  });

  it("adds biggest buy and dividends when dollars are on", () => {
    expect(toShareCard(SAMPLE_TRADER, { showDollars: true }).dollars).toEqual({
      currency: "USD",
      biggestBuy: { symbol: "NVDA", amount: 12480 },
      dividendsTotal: 184.32,
    });
    expect(toShareCard(SAMPLE_HOLDER, { showDollars: true }).dollars).toEqual({
      currency: "USD",
      biggestBuy: null,
      dividendsTotal: 312.4,
    });
  });

  it("falls back to holdings for tickers when a trader has no ticker ranking", () => {
    const card = toShareCard({ ...SAMPLE_TRADER, topTickers: null }, { showDollars: false });
    expect(card.tickers).toEqual(["NVDA", "VOO", "SPCX"]);
  });

  it("stamps the coverage only when it is under six months", () => {
    const late: RecapSummary = {
      ...SAMPLE_TRADER,
      coverage: { start: "2026-08-03", end: "2026-12-01", fullYear: false, showSince: true },
    };
    expect(toShareCard(late, { showDollars: false }).coverageLabel).toBe("since Aug 3");
    const partial: RecapSummary = {
      ...SAMPLE_TRADER,
      coverage: { start: "2026-03-03", end: "2026-12-01", fullYear: false, showSince: false },
    };
    expect(toShareCard(partial, { showDollars: false }).coverageLabel).toBeNull();
  });
});

describe("coverageLabel", () => {
  it("formats a date-only start without shifting the day", () => {
    expect(coverageLabel({ start: "2026-03-03", end: "2026-12-01", fullYear: false, showSince: true })).toBe(
      "since Mar 3",
    );
    expect(coverageLabel({ start: "2026-12-01", end: "2026-12-01", fullYear: false, showSince: true })).toBe(
      "since Dec 1",
    );
  });
});
