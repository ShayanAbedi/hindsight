import { describe, expect, it } from "vitest";
import { SLIDE_ORDER, validateSummary, type RecapInput, type RecapStats } from "@/lib/contracts";
import { computeRecap } from "./index";
import { account, cash, position, recapInput, txn, weekdays } from "./builders";

function run(input: RecapInput): RecapStats {
  const stats = computeRecap(input);
  expect(validateSummary(stats)).toEqual([]);
  return stats;
}

const quarterlyVooDividends = ["2026-03-27", "2026-06-29", "2026-09-28"].map((d) =>
  txn("DIVIDEND", "VOO", d, { kind: "etf", units: null, price: null, amount: 78.1 }),
);

describe("one ETF, no trades", () => {
  const stats = run(
    recapInput({
      accounts: [account({ cash: [cash(300)] })],
      positions: [position("VOO", 9700, { kind: "etf" })],
      transactions: quarterlyVooDividends,
    }),
  );

  it("is a holdings recap with the single-ETF slides", () => {
    expect(stats.mode).toBe("holdings");
    expect(stats.status).toBe("complete");
    expect(stats.slides).toEqual([
      "opener",
      "holdings",
      "etf-lookthrough",
      "allocation",
      "worst-days",
      "held-through",
      "awards",
      "trader-age",
      "finale",
    ]);
    expect(stats.tradeCount).toBeNull();
    expect(stats.yearPicture).toBeNull();
  });

  it("weights include cash and the look-through uses the verified table", () => {
    expect(stats.holdings).toMatchObject({
      positions: 1,
      top: [{ symbol: "VOO", kind: "etf", weightPct: 97 }],
      biggest: { symbol: "VOO", weightPct: 97 },
      cashPct: 3,
    });
    expect(stats.lookthrough).toEqual({ symbol: "VOO", companies: 500 });
    expect(stats.allocation?.slices).toEqual([
      { kind: "etf", weightPct: 97 },
      { kind: "cash", weightPct: 3 },
    ]);
  });

  it("did nothing on the big days, held through the correction, and is Diamond Hands", () => {
    expect(stats.nov5).toEqual({ action: "nothing", buys: 0, sells: 0, tickers: [], quiz: null, quizKey: { bought: false, sold: false, held: true, "not-watching": true } });
    expect(stats.nov23?.action).toBe("nothing");
    expect(stats.heldThrough).toEqual({ sells: 0, positionsHeld: 1 });
    expect(stats.archetype).toEqual({ id: "diamond-hands", name: "Diamond Hands", ticker: null });
  });

  it("dividends: count, months, cadence over the covered period; total is in the dominant currency", () => {
    expect(stats.currency).toBe("USD");
    expect(stats.dividends).toMatchObject({
      payments: 3,
      payers: 1,
      topPayer: "VOO",
      months: 3,
      reinvestments: 0,
      total: 234.3,
      currency: "USD",
    });
    // Jan 1 to Nov 27 is 331 days; 331 / 3 = 110.
    expect(stats.dividends?.everyNDays).toBe(110);
    expect(stats.fees).toBeNull();
  });
});

describe("one ETF with recurring buys", () => {
  const months = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11"];
  const buys = months.map((m) => txn("BUY", "VOO", `2026-${m}-15T14:35:00Z`, { kind: "etf", units: 1, price: 500 }));
  const stats = run(
    recapInput({
      positions: [position("VOO", 6000, { kind: "etf" })],
      transactions: [...buys, txn("REI", "VOO", "2026-03-31", { kind: "etf", amount: 20 })],
    }),
  );

  it("finds a monthly autopilot on the 15th", () => {
    expect(stats.autopilot).toEqual({ symbol: "VOO", buys: 11, cadence: "monthly", typicalDayOfMonth: 15 });
    // A legacy slide: the section is still computed, the new story does not list it.
    expect(stats.slides).not.toContain("autopilot");
  });

  it("counts trades but not the reinvestment", () => {
    expect(stats.tradeCount).toMatchObject({ trades: 11, buys: 11, sells: 0, tickers: 1, otherCurrencyTrades: 0 });
    expect(stats.topTickers).toBeNull();
    expect(stats.couldntQuit).toBeNull();
  });

  it("monthly buys of one ticker make The DCA Bot, not Full Port", () => {
    expect(stats.archetype).toEqual({ id: "dca-bot", name: "The DCA Bot", ticker: null });
  });

  it("the biggest buy is the first of the equal buys", () => {
    expect(stats.biggestBuy).toEqual({ symbol: "VOO", date: "2026-01-15", amount: 500, currency: "USD" });
  });
});

describe("an account that started late in 2026", () => {
  const stats = run(
    recapInput({
      accounts: [account({ firstTransactionDate: "2026-08-10" })],
      positions: [position("AAPL", 1000), position("MSFT", 1000)],
      transactions: [
        txn("CONTRIBUTION", null, "2026-08-10", { amount: 2000 }),
        txn("BUY", "AAPL", "2026-08-11T15:00:00Z"),
        txn("BUY", "MSFT", "2026-09-02T15:00:00Z"),
        txn("BUY", "AAPL", "2026-10-01T15:00:00Z"),
      ],
    }),
  );

  it("coverage starts at the first transaction and copy says 'since'", () => {
    expect(stats.coverage).toEqual({ start: "2026-08-10", end: "2026-11-27", fullYear: false, showSince: true });
  });

  it("the opener is the rookie variant anchored to Nov 5", () => {
    expect(stats.opener).toEqual({ variant: "rookie", firstMomentAfterStart: "nov5-selloff" });
  });

  it("months before coverage are zero and the archetype is The New Listing", () => {
    expect(stats.yearPicture?.monthlyTrades).toEqual([0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0]);
    expect(stats.yearPicture?.busiestMonth).toEqual({ month: 7, trades: 1 });
    expect(stats.archetype.id).toBe("new-listing");
  });

  it("history starting in the first half is still 'your 2026'", () => {
    const early = run(recapInput({ accounts: [account({ firstTransactionDate: "2026-06-30" })] }));
    expect(early.coverage).toMatchObject({ start: "2026-06-30", fullYear: false, showSince: false });
    expect(early.opener.variant).toBe("standard");
  });

  it("an account opened after Nov 23 has no moment to anchor to", () => {
    const late = run(recapInput({ accounts: [account({ firstTransactionDate: "2026-11-24" })] }));
    expect(late.opener).toEqual({ variant: "rookie", firstMomentAfterStart: null });
    expect(late.slides).not.toContain("nov5");
    expect(late.slides).not.toContain("nov23");
  });
});

describe("mostly cash", () => {
  const stats = run(
    recapInput({
      accounts: [account({ cash: [cash(8000)] })],
      positions: [position("AAPL", 1500), position("KO", 500)],
      transactions: [txn("BUY", "AAPL", "2026-02-03T15:00:00Z"), txn("BUY", "KO", "2026-04-03T15:00:00Z")],
    }),
  );

  it("reports the cash share and picks Dry Powder", () => {
    expect(stats.holdings?.cashPct).toBe(80);
    expect(stats.holdings?.top.map((t) => [t.symbol, t.weightPct])).toEqual([
      ["AAPL", 15],
      ["KO", 5],
    ]);
    expect(stats.archetype.id).toBe("dry-powder");
  });

  it("allocation is a holdings-mode slide only", () => {
    expect(stats.mode).toBe("trades");
    expect(stats.allocation).toBeNull();
  });
});

describe("options only", () => {
  const call = { optionType: "CALL" as const, expiration: "2026-11-13" };
  const put = { optionType: "PUT" as const, expiration: "2026-12-18" };
  const stats = run(
    recapInput({
      transactions: [
        // Opened Monday Nov 9, expires Friday Nov 13: same calendar week.
        txn("BUY_TO_OPEN", "NVDA", "2026-11-09T15:00:00Z", { option: call, price: 2 }),
        txn("SELL_TO_CLOSE", "NVDA", "2026-11-10T15:00:00Z", { option: call, price: 3 }),
        txn("BUY_TO_OPEN", "NVDA", "2026-11-11T15:00:00Z", { option: call, price: 1 }),
        txn("BUY_TO_OPEN", "TSLA", "2026-10-01T15:00:00Z", { option: put, price: 4 }),
        txn("OPTIONEXPIRATION", "NVDA", "2026-11-13", { option: call }),
      ],
    }),
  );

  it("counts options trades under the underlying and ignores the expiration", () => {
    expect(stats.tradeCount).toMatchObject({ trades: 4, buys: 3, sells: 1, tickers: 2, otherCurrencyTrades: 0 });
    expect(stats.topTickers?.[0]).toEqual({ symbol: "NVDA", trades: 3, sharePct: 75 });
  });

  it("fills the options section", () => {
    expect(stats.options).toEqual({
      trades: 4,
      callsPct: 75,
      putsPct: 25,
      soldToOpenPct: 0,
      sameWeekExpiries: 2,
      topUnderlying: "NVDA",
    });
  });

  it("most trades bought to open is The Lotto Desk", () => {
    expect(stats.archetype.id).toBe("lotto-desk");
  });

  it("a premium buy's amount includes the multiplier", () => {
    expect(stats.biggestBuy).toEqual({ symbol: "TSLA", date: "2026-10-01", amount: 400, currency: "USD" });
  });
});

describe("5,000 trades", () => {
  const symbols = ["AAPL", "MSFT", "NVDA", "AMD", "TSLA", "META", "AMZN", "GOOGL", "SPY", "QQQ"];
  const days = weekdays("2026-01-02", "2026-11-27");
  const transactions = Array.from({ length: 5000 }, (_, i) =>
    txn(i % 3 === 0 ? "SELL" : "BUY", symbols[i % symbols.length], `${days[i % days.length]}T${String(14 + (i % 6)).padStart(2, "0")}:00:00Z`, {
      price: 50 + (i % 400),
      fee: i % 10 === 0 ? 0.65 : 0,
    }),
  );

  it("runs fast and stays consistent", () => {
    const t0 = performance.now();
    const stats = run(recapInput({ transactions }));
    const ms = performance.now() - t0;
    expect(ms).toBeLessThan(500);
    expect(stats.tradeCount?.trades).toBe(5000);
    expect(stats.yearPicture?.monthlyTrades.reduce((a, b) => a + b, 0)).toBe(5000);
    expect(stats.yearPicture?.tradingDays).toBe(days.length);
    expect(stats.fees).toEqual({ count: 500, total: 325, currency: "USD" });
    expect(stats.archetype.id).toBe("human-algo");
  });
});

describe("mixed currencies", () => {
  const stats = run(
    recapInput({
      transactions: [
        txn("BUY", "SHOP", "2026-02-02T15:00:00Z", { currency: "CAD", price: 900 }),
        txn("BUY", "RY", "2026-02-03T15:00:00Z", { currency: "CAD", price: 150 }),
        txn("SELL", "RY", "2026-03-03T15:00:00Z", { currency: "CAD", price: 160, fee: 9.99 }),
        txn("BUY", "AAPL", "2026-02-04T15:00:00Z", { currency: "USD", price: 5000, fee: 1 }),
        txn("DIVIDEND", "RY", "2026-02-24", { currency: "CAD", amount: 12 }),
        txn("DIVIDEND", "AAPL", "2026-02-13", { currency: "USD", amount: 3 }),
      ],
    }),
  );

  it("the dominant currency is the one with most trades", () => {
    expect(stats.currency).toBe("CAD");
    expect(stats.tradeCount).toMatchObject({ trades: 4, otherCurrencyTrades: 1 });
  });

  it("dollar figures only sum the dominant currency", () => {
    // The USD buy is bigger in raw numbers but cannot be compared without conversion.
    expect(stats.biggestBuy).toEqual({ symbol: "SHOP", date: "2026-02-02", amount: 900, currency: "CAD" });
    expect(stats.fees).toEqual({ count: 2, total: 9.99, currency: "CAD" });
    expect(stats.dividends).toMatchObject({ payments: 2, payers: 2, total: 12, currency: "CAD" });
  });

  it("holdings weights only use the dominant currency and say how many were left out", () => {
    const mixed = run(
      recapInput({
        accounts: [account({ cash: [cash(100, "USD"), cash(5000, "CAD")] })],
        positions: [position("AAPL", 600), position("MSFT", 300), position("RY", 5000, { currency: "CAD" })],
      }),
    );
    // No trades: the currency most positions and cash balances are in.
    expect(mixed.currency).toBe("USD");
    expect(mixed.holdings).toMatchObject({
      positions: 3,
      top: [
        { symbol: "AAPL", weightPct: 60 },
        { symbol: "MSFT", weightPct: 30 },
      ],
      cashPct: 10,
      otherCurrencyPositions: 1,
    });
  });
});

describe("crypto-priced trades", () => {
  const stats = run(
    recapInput({
      transactions: [
        txn("BUY", "ETH", "2026-05-01T15:00:00Z", { kind: "crypto", currency: null, price: 0.05, units: 10 }),
        txn("BUY", "SOL", "2026-05-02T15:00:00Z", { kind: "crypto", currency: "BTC", price: 0.002, units: 10 }),
        txn("BUY", "BTC", "2026-05-03T15:00:00Z", { kind: "crypto", currency: "USD", price: 60000, units: 0.01 }),
      ],
    }),
  );

  it("count as trades but stay out of the dollar figures", () => {
    expect(stats.currency).toBe("USD");
    expect(stats.tradeCount).toMatchObject({ trades: 3, otherCurrencyTrades: 2, tickers: 3 });
    expect(stats.biggestBuy).toEqual({ symbol: "BTC", date: "2026-05-03", amount: 600, currency: "USD" });
  });

  it("with only crypto-priced trades there is no currency and no biggest buy", () => {
    const only = run(
      recapInput({ transactions: [txn("BUY", "ETH", "2026-05-01T15:00:00Z", { kind: "crypto", currency: null })] }),
    );
    expect(only.currency).toBeNull();
    expect(only.biggestBuy).toBeNull();
    expect(only.slides).not.toContain("biggest-buy");
  });
});

describe("trade days", () => {
  it("a midnight-UTC timestamp is a date-only value and used as is", () => {
    const stats = run(recapInput({ transactions: [txn("BUY", "AAPL", "2026-11-05")] }));
    expect(stats.yearPicture?.days).toEqual([{ date: "2026-11-05", trades: 1 }]);
    expect(stats.nov5).toMatchObject({ action: "bought", buys: 1, tickers: ["AAPL"] });
  });

  it("an after-hours trade that crosses the UTC date line stays on its New York day", () => {
    // 8:30 pm in New York on Nov 5 is 01:30 UTC on Nov 6.
    const stats = run(
      recapInput({
        transactions: [
          txn("SELL", "NVDA", "2026-11-06T01:30:00Z"),
          // Summer time: 11 pm New York on Jun 11 is 03:00 UTC on Jun 12.
          txn("BUY", "SPCX", "2026-06-12T03:00:00Z"),
        ],
      }),
    );
    expect(stats.nov5).toMatchObject({ action: "sold", sells: 1, tickers: ["NVDA"] });
    expect(stats.yearPicture?.days.map((d) => d.date)).toEqual(["2026-06-11", "2026-11-05"]);
    expect(stats.listings?.[0]).toMatchObject({ symbol: "SPCX", tradedOnListingDay: false, firstTradeDate: "2026-06-11" });
  });

  it("ignores non-trade types entirely", () => {
    const stats = run(
      recapInput({
        transactions: [
          txn("TRANSFER", "AAPL", "2026-03-02"),
          txn("CONTRIBUTION", null, "2026-03-02", { amount: 1000 }),
          txn("WITHDRAWAL", null, "2026-03-03", { amount: 100 }),
          txn("INTEREST", null, "2026-03-04", { amount: 1 }),
          txn("SPLIT", "NVDA", "2026-03-05"),
          txn("OPTIONASSIGNMENT", "NVDA", "2026-03-06"),
          txn("SOMETHING_NEW", "NVDA", "2026-03-06"),
        ],
      }),
    );
    expect(stats.mode).toBe("holdings");
    expect(stats.tradeCount).toBeNull();
  });
});

describe("paper accounts in the input", () => {
  const stats = run(
    recapInput({
      accounts: [account(), account({ id: "paper", isPaper: true, cash: [cash(100000)] })],
      positions: [position("AAPL", 1000), position("TSLA", 50000, { accountId: "paper" })],
      transactions: [
        txn("BUY", "AAPL", "2026-03-02T15:00:00Z"),
        ...Array.from({ length: 300 }, () => txn("BUY", "TSLA", "2026-03-03T15:00:00Z", { accountId: "paper" })),
      ],
    }),
  );

  it("are excluded and counted in the notice", () => {
    expect(stats.notices).toEqual({ paperAccountsExcluded: 1, accountsWithoutHistory: 0 });
    expect(stats.tradeCount?.trades).toBe(1);
    expect(stats.holdings).toMatchObject({ positions: 1, cashPct: 0 });
    expect(stats.paperRecap).toBeUndefined();
  });
});

describe("a grant with paper accounts only", () => {
  const stats = run(
    recapInput({
      accounts: [account({ id: "paper", isPaper: true })],
      positions: [position("TSLA", 50000, { accountId: "paper" })],
      transactions: [
        txn("BUY", "TSLA", "2026-03-02T15:00:00Z", { accountId: "paper" }),
        txn("BUY", "TSLA", "2026-03-03T15:00:00Z", { accountId: "paper" }),
      ],
    }),
  );

  it("gets a paper recap built from them", () => {
    expect(stats.paperRecap).toBe(true);
    expect(stats.mode).toBe("trades");
    expect(stats.tradeCount?.trades).toBe(2);
    expect(stats.holdings).toMatchObject({ positions: 1 });
    expect(stats.notices).toEqual({ paperAccountsExcluded: 0, accountsWithoutHistory: 0 });
  });
});

describe("a silent account (never synced, nothing to show) beside accounts with history", () => {
  const input = () =>
    recapInput({
      accounts: [account({ id: "a" }), account({ id: "b", historySilent: true, firstTransactionDate: null, lastSyncedDate: null })],
      transactions: [txn("BUY", "NVDA", "2026-03-02T15:00:00Z", { accountId: "a" }), txn("SELL", "NVDA", "2026-06-02T15:00:00Z", { accountId: "a" })],
    });

  it("is named in the notices", () => {
    expect(computeRecap(input()).notices.accountsWithoutHistory).toBe(1);
  });

  it("does not hold the recap in pending or strip the sections that need complete history", () => {
    const stats = computeRecap(input());
    const without = computeRecap({ ...input(), accounts: [account({ id: "a" })] });
    expect(stats.status).toBe("complete");
    expect(stats.holdingTime).toEqual(without.holdingTime);
    expect(stats.holdingTime).not.toBeNull();
    expect(stats.worstDays).toEqual(without.worstDays);
    expect(stats.card).toEqual(without.card);
  });

  it("is not counted twice when history was also refused", () => {
    const stats = computeRecap(recapInput({ accounts: [account({ id: "a" }), account({ id: "b", historySilent: true, historyUnavailable: true })] }));
    expect(stats.notices.accountsWithoutHistory).toBe(1);
  });
});

describe("an account with historyUnavailable", () => {
  const stats = run(
    recapInput({
      accounts: [
        account({ id: "a", firstTransactionDate: "2026-09-01" }),
        account({ id: "b", historyUnavailable: true, initialSyncCompleted: false, firstTransactionDate: "2018-01-01" }),
      ],
      positions: [position("AAPL", 1000, { accountId: "a" }), position("VOO", 1000, { accountId: "b", kind: "etf" })],
      transactions: [txn("BUY", "AAPL", "2026-09-02T15:00:00Z", { accountId: "a" })],
      quiz: { "nov5-selloff": "held" },
    }),
  );

  it("is counted in the notice and does not hold the build in pending", () => {
    expect(stats.notices.accountsWithoutHistory).toBe(1);
    expect(stats.status).toBe("complete");
  });

  it("does not stretch coverage, but its holdings still count", () => {
    expect(stats.coverage.start).toBe("2026-09-01");
    expect(stats.holdings?.positions).toBe(2);
  });

  it("makes no claim that nothing happened", () => {
    expect(stats.nov5).toBeNull();
    expect(stats.nov23).toBeNull();
    expect(stats.heldThrough).toBeNull();
  });
});

describe("initial sync not finished", () => {
  const stats = run(
    recapInput({
      accounts: [account({ initialSyncCompleted: false, firstTransactionDate: null })],
      positions: [position("VOO", 1000, { kind: "etf" })],
      transactions: [txn("BUY", "AAPL", "2026-11-05T15:00:00Z")],
    }),
  );

  it("is history-pending and only claims what the partial data shows", () => {
    expect(stats.status).toBe("history-pending");
    expect(stats.nov5).toMatchObject({ action: "bought", quiz: null });
    expect(stats.nov23).toBeNull();
    expect(stats.heldThrough).toBeNull();
  });
});

describe("quiz receipts", () => {
  const stats = run(
    recapInput({
      positions: [position("SPCX", 1500)],
      transactions: [
        txn("BUY", "NVDA", "2026-11-05T15:00:00Z"),
        txn("BUY", "SPCX", "2026-06-12T14:00:00Z"),
        txn("SELL", "SPCX", "2026-06-15T14:00:00Z"),
        txn("BUY", "SPCX", "2026-06-16T14:00:00Z"),
      ],
      quiz: {
        "nov5-selloff": "held",
        "spcx-listing": "bought",
        "ant-listing": "bought",
      },
    }),
  );

  it("compare each answer with the trades", () => {
    expect(stats.nov5?.quiz).toEqual({ said: "held", matches: false });
    expect(stats.nov23?.quiz).toBeNull();
    expect(stats.listings).toEqual([
      {
        symbol: "SPCX",
        tradedOnListingDay: true,
        firstTradeDate: "2026-06-12",
        firstAction: "bought",
        trades: 3,
        holdsNow: true,
        quiz: { said: "bought", matches: true },
        quizKey: { bought: true, sold: true, held: true, "not-watching": false },
      },
    ]);
  });

  it("counts round trips and the fastest flip", () => {
    expect(stats.couldntQuit).toEqual({ symbol: "SPCX", roundTrips: 1, fastestFlip: { symbol: "SPCX", days: 3 } });
  });

  it("bought SPCX on listing day is The IPO Tourist", () => {
    expect(stats.archetype.id).toBe("ipo-tourist");
  });
});

describe("every input passes validateSummary", () => {
  it("including an empty grant", () => {
    const stats = run(recapInput({ accounts: [] }));
    expect(stats.slides[0]).toBe("opener");
    expect(stats.slides.at(-1)).toBe("finale");
    expect(stats.currency).toBeNull();
  });

  it("slides are always in SLIDE_ORDER and every listed section is filled", () => {
    const stats = run(
      recapInput({
        positions: [position("VOO", 1000, { kind: "etf" })],
        transactions: [txn("BUY", "VOO", "2026-11-23T15:00:00Z", { fee: 0 })],
      }),
    );
    const indexes = stats.slides.map((s) => SLIDE_ORDER.indexOf(s));
    expect([...indexes].sort((a, b) => a - b)).toEqual(indexes);
    expect(stats.slides).not.toContain("fees");
  });

  it("is pure: the same input gives the same output", () => {
    const input = recapInput({ transactions: [txn("BUY", "AAPL", "2026-02-02T15:00:00Z")] });
    expect(computeRecap(input)).toEqual(computeRecap(structuredClone(input)));
  });
});
