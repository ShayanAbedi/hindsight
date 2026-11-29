import { describe, expect, it } from "vitest";
import { SCORE_IDS, validateSummary, type RecapStats, type Txn } from "@/lib/contracts";
import { traderAge, type AgeFacts } from "./age";
import { activityScore, incomeScore, loyaltyScore, nerveScore, patienceScore, rangeScore } from "./card";
import { guessSection } from "./guess";
import { computeRecap } from "./index";
import { account, cash, position, recapInput, txn, weekdays } from "./builders";

const inRange = (n: number) => Number.isInteger(n) && n >= 0 && n <= 99;

function increasing(values: number[]) {
  for (const v of values) expect(inRange(v)).toBe(true);
  for (let i = 1; i < values.length; i++) expect(values[i]).toBeGreaterThanOrEqual(values[i - 1]);
  expect(values[values.length - 1]).toBeGreaterThan(values[0]);
}

describe("score scales", () => {
  it("activity rises with trades per month and stays in 0..99", () => {
    increasing([0, 0.5, 1, 5, 10, 30, 60, 500, 1e6].map(activityScore));
    expect(activityScore(0)).toBe(0);
    expect(activityScore(60)).toBe(99);
    expect(activityScore(1e9)).toBe(99);
  });

  it("nerve rises with worst days bought, falls with worst days sold, and rewards holding through", () => {
    increasing([0, 1, 2, 3, 4, 5].map((bought) => nerveScore({ bought, sold: 0, heldThrough: false })));
    increasing([5, 4, 3, 2, 1, 0].map((sold) => nerveScore({ bought: 0, sold, heldThrough: false })));
    expect(nerveScore({ bought: 0, sold: 0, heldThrough: true })).toBeGreaterThan(nerveScore({ bought: 0, sold: 0, heldThrough: false }));
    expect(nerveScore({ bought: 0, sold: 5, heldThrough: false })).toBe(0);
    expect(nerveScore({ bought: 5, sold: 0, heldThrough: true })).toBe(99);
  });

  it("patience rises with the typical hold and with the share still held", () => {
    increasing([0, 1, 3, 11, 60, 365, 5000].map((d) => patienceScore({ typicalHoldDays: d, stillHeldPct: 20 })));
    increasing([0, 10, 50, 90, 100].map((p) => patienceScore({ typicalHoldDays: 5, stillHeldPct: p })));
    expect(patienceScore({ typicalHoldDays: 0, stillHeldPct: 0 })).toBe(0);
    expect(patienceScore({ typicalHoldDays: null, stillHeldPct: 100 })).toBe(99);
  });

  it("loyalty rises with the top ticker's share", () => {
    increasing([0, 5, 10, 33, 50, 100].map(loyaltyScore));
    expect(loyaltyScore(100)).toBe(99);
    expect(loyaltyScore(0)).toBe(0);
  });

  it("range rises with the number of tickers", () => {
    increasing([0, 1, 2, 5, 27, 60, 4000].map(rangeScore));
    expect(rangeScore(1)).toBe(0);
    expect(rangeScore(60)).toBe(99);
  });

  it("income rises with payouts a year", () => {
    increasing([0, 1, 4, 12, 52, 400].map(incomeScore));
    expect(incomeScore(0)).toBe(0);
    expect(incomeScore(52)).toBe(99);
  });
});

describe("trader age", () => {
  const base: AgeFacts = {
    trades: 40,
    tradesPerMonth: 4,
    typicalHoldDays: 30,
    optionsPct: 0,
    fundPct: 0,
    singleFund: null,
    dividendPayments: 0,
    historyComplete: true,
  };

  it("is younger with more trades, shorter holds and more options; older with funds and dividends", () => {
    const age = (over: Partial<AgeFacts>) => traderAge({ ...base, ...over }).age;
    expect(age({ tradesPerMonth: 40 })).toBeLessThan(age({ tradesPerMonth: 4 }));
    expect(age({ typicalHoldDays: 2 })).toBeLessThan(age({ typicalHoldDays: 30 }));
    expect(age({ typicalHoldDays: 200 })).toBeGreaterThan(age({ typicalHoldDays: 30 }));
    expect(age({ optionsPct: 80 })).toBeLessThan(age({ optionsPct: 0 }));
    expect(age({ fundPct: 90 })).toBeGreaterThan(age({ fundPct: 0 }));
    expect(age({ dividendPayments: 12 })).toBeGreaterThan(age({ dividendPayments: 0 }));
  });

  it("bottoms out at 18 for a hyperactive options trader", () => {
    const r = traderAge({ ...base, trades: 5000, tradesPerMonth: 450, typicalHoldDays: 0, optionsPct: 90 });
    expect(r.age).toBe(18);
    expect(r.basis.length).toBeGreaterThanOrEqual(2);
    expect(r.basis.length).toBeLessThanOrEqual(3);
    expect(r.basis[0]).toBe("5,000 trades");
  });

  it("tops out at 80 for a holder of one fund with dividends and no trades", () => {
    const r = traderAge({ ...base, trades: 0, tradesPerMonth: 0, typicalHoldDays: null, fundPct: 100, singleFund: "VOO", dividendPayments: 12 });
    expect(r.age).toBe(80);
    expect(r.basis).toEqual(["no trades all year", "one fund: VOO", "12 dividend payouts"]);
  });

  it("always gives two or three plain reasons with no dollar figure", () => {
    for (const over of [{}, { trades: 1, tradesPerMonth: 0.1, typicalHoldDays: null }, { trades: 0, tradesPerMonth: 0, typicalHoldDays: null }]) {
      const r = traderAge({ ...base, ...over });
      expect(r.age).toBeGreaterThanOrEqual(18);
      expect(r.age).toBeLessThanOrEqual(80);
      expect(r.basis.length).toBeGreaterThanOrEqual(2);
      expect(r.basis.length).toBeLessThanOrEqual(3);
      for (const b of r.basis) expect(b).not.toMatch(/\$/);
    }
  });

  it("does not claim no trades when history is incomplete", () => {
    const r = traderAge({ ...base, trades: 0, tradesPerMonth: 0, typicalHoldDays: null, historyComplete: false });
    expect(r.basis.join(" ")).not.toMatch(/no trades all year/);
  });
});

describe("the guess", () => {
  it("has three ascending, clearly different choices including the true count", () => {
    for (let n = 1; n <= 3000; n += n < 50 ? 1 : 37) {
      for (const seed of [0, 1, 2, 17]) {
        const g = guessSection(n, seed);
        expect(g.options[g.answerIndex]).toBe(n);
        expect(g.options[0]).toBeGreaterThanOrEqual(1);
        for (let i = 0; i < 3; i++) {
          expect(Number.isInteger(g.options[i])).toBe(true);
          if (i > 0) expect(g.options[i]).toBeGreaterThan(g.options[i - 1]);
          if (i !== g.answerIndex) {
            const ratio = Math.max(g.options[i], n) / Math.min(g.options[i], n);
            expect(ratio).toBeGreaterThanOrEqual(1.8);
          }
        }
      }
    }
  });

  it("is deterministic and does not always put the answer in the same place", () => {
    expect(guessSection(212, 5)).toEqual(guessSection(212, 5));
    const positions = new Set([100, 150, 212, 340, 75, 999].flatMap((n) => [0, 1, 2].map((s) => guessSection(n, s).answerIndex)));
    expect(positions).toEqual(new Set([0, 1, 2]));
  });

  it("puts a count of one first, since nothing is clearly below it", () => {
    for (const seed of [0, 1, 2]) expect(guessSection(1, seed).answerIndex).toBe(0);
  });
});

function card(stats: RecapStats) {
  expect(validateSummary(stats)).toEqual([]);
  expect(stats.card).not.toBeNull();
  const lines = stats.card!.lines;
  expect(lines.map((l) => l.id)).toEqual([...SCORE_IDS]);
  for (const line of lines) {
    expect(inRange(line.score)).toBe(true);
    expect(line.note.length).toBeGreaterThan(0);
    expect(line.note).not.toMatch(/\$|USD|\d+\.\d{2}/);
    expect(stats.slides).toContain(line.slide);
  }
  return Object.fromEntries(lines.map((l) => [l.id, l]));
}

describe("the card on whole recaps", () => {
  it("a 5,000-trade person gets a busy, wide, impatient card", () => {
    const days = weekdays("2026-01-05", "2026-11-25");
    const symbols = Array.from({ length: 40 }, (_, i) => `S${i}`);
    const tx: Txn[] = [];
    for (let i = 0; i < 5000; i++) {
      const s = symbols[Math.floor(i / 2) % 40];
      const day = days[Math.floor(i / 2) % days.length];
      tx.push(txn(i % 2 ? "SELL" : "BUY", s, `${day}T${14 + (i % 6)}:30:00Z`));
    }
    const stats = computeRecap(recapInput({ transactions: tx }));
    const c = card(stats);
    expect(c.activity.score).toBe(99);
    expect(c.activity.note).toBe(`5,000 trades on ${stats.yearPicture!.tradingDays} days`);
    expect(c.range.score).toBeGreaterThan(85);
    expect(c.patience.score).toBeLessThan(20);
    expect(c.loyalty.score).toBeLessThan(30);
    expect(c.income).toMatchObject({ score: 0, note: "no dividends in 2026" });
    expect(stats.traderAge!.age).toBeLessThan(30);
  });

  it("a one-ETF holder gets a calm, loyal card filled from the holdings slides", () => {
    const stats = computeRecap(
      recapInput({
        accounts: [account({ cash: [cash(300)] })],
        positions: [position("VOO", 9700, { kind: "etf" })],
        transactions: ["2026-03-27", "2026-06-29", "2026-09-28"].map((d) => txn("DIVIDEND", "VOO", d, { kind: "etf", amount: 78.1 })),
      }),
    );
    const c = card(stats);
    expect(c.activity).toEqual({ id: "activity", score: 0, note: "no trades in 2026", slide: "opener" });
    expect(c.nerve).toMatchObject({ slide: "held-through", note: "sold nothing through the correction" });
    expect(c.nerve.score).toBeGreaterThanOrEqual(75);
    expect(c.patience).toEqual({ id: "patience", score: 99, note: "sold nothing in 2026", slide: "held-through" });
    expect(c.loyalty).toEqual({ id: "loyalty", score: 98, note: "97% in VOO", slide: "holdings" });
    expect(c.range).toEqual({ id: "range", score: 0, note: "one position", slide: "etf-lookthrough" });
    expect(c.income).toMatchObject({ note: "3 payouts", slide: "holdings" });
    expect(c.income.score).toBeGreaterThan(30);
    expect(stats.traderAge!.age).toBeGreaterThan(65);
  });

  it("no dollar amount moves any score", () => {
    const build = (value: number, price: number) =>
      computeRecap(
        recapInput({
          positions: [position("AAPL", value), position("MSFT", value / 3)],
          transactions: [
            txn("BUY", "AAPL", "2026-02-02T15:00:00Z", { price }),
            txn("SELL", "AAPL", "2026-02-10T15:00:00Z", { price: price * 2 }),
            txn("BUY", "MSFT", "2026-11-05T15:00:00Z", { price }),
            txn("DIVIDEND", "MSFT", "2026-06-11", { amount: price / 10 }),
          ],
        }),
      );
    expect(build(1000, 10).card).toEqual(build(987654, 4321).card);
  });

  it("history still syncing: lines that need full history say so and score 0", () => {
    const stats = computeRecap(
      recapInput({ accounts: [account({ initialSyncCompleted: false })], positions: [position("AAPL", 1000)] }),
    );
    const c = card(stats);
    expect(c.nerve).toMatchObject({ score: 0, note: "history still syncing" });
    expect(c.patience).toMatchObject({ score: 0, note: "history still syncing" });
    expect(c.activity.note).not.toMatch(/no trades/);
  });
});
