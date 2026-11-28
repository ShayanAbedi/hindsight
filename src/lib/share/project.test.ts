import { describe, expect, it } from "vitest";
import { buildPiece } from "@/lib/piece";
import type { RecapSummary } from "@/lib/contracts";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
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

it("records the look only when one is given", () => {
  expect(toShareCard(SAMPLE_TRADER, { showDollars: false })).not.toHaveProperty("look");
  expect(toShareCard(SAMPLE_TRADER, { showDollars: false, look: "plate" }).look).toBe("plate");
});

describe("toShareCard", () => {
  it("projects the trader's finale", () => {
    const { piece, ...card } = toShareCard(SAMPLE_TRADER, { showDollars: false });
    expect(piece).toEqual(buildPiece(SAMPLE_TRADER));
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
    // The piece is a list of coordinates, where any digits can turn up by chance; its own
    // tests prove it never reads a dollar figure, so the digit search covers the rest of the card.
    const json = JSON.stringify({ ...card, piece: undefined });
    for (const figure of privateFigures(summary)) expect(json).not.toContain(figure);
    expect(JSON.stringify(card.piece)).not.toMatch(/"(amount|total|currency)"/);
    expect(json).not.toMatch(/"(amount|total|dividendsTotal|biggestBuy|fees)"/);
  });

  it.each(FIXTURES)("never carries fees or account details for the %s, even with dollars on", (_, summary) => {
    const json = JSON.stringify({ ...toShareCard(summary, { showDollars: true }), piece: undefined });
    if (summary.fees) expect(json).not.toContain(String(summary.fees.total));
    expect(json).not.toMatch(/account|brokerage|notices/i);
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
