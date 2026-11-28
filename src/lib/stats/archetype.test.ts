import { describe, expect, it } from "vitest";
import { validateSummary, type ArchetypeId, type RecapInput, type Txn } from "@/lib/contracts";
import { computeRecap } from "./index";
import { account, cash, position, recapInput, txn, weekdays } from "./builders";

function archetypeOf(input: RecapInput): ArchetypeId {
  const stats = computeRecap(input);
  expect(validateSummary(stats)).toEqual([]);
  return stats.archetype.id;
}

/** Weekdays well away from the knife-catcher windows (Mar 30-31, Nov 5-20) and the listing days. */
const quietDays = weekdays("2026-01-05", "2026-03-20").concat(weekdays("2026-04-06", "2026-06-05"), weekdays("2026-07-06", "2026-10-02"));
const at = (i: number) => `${quietDays[i % quietDays.length]}T15:00:00Z`;

const sto = (symbol: string, date: string) =>
  txn("SELL_TO_OPEN", symbol, date, { option: { optionType: "PUT", expiration: "2026-12-18" }, price: 1 });
const bto = (symbol: string, date: string) =>
  txn("BUY_TO_OPEN", symbol, date, { option: { optionType: "CALL", expiration: "2026-12-18" }, price: 1 });
const buy = (symbol: string, date: string) => txn("BUY", symbol, date);
const sell = (symbol: string, date: string) => txn("SELL", symbol, date);

function monthly(symbol: string, day: string): Txn[] {
  return ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11"].map((m) =>
    txn("BUY", symbol, `2026-${m}-${day}T15:00:00Z`, { kind: "etf" }),
  );
}

describe("archetypes: what triggers each one", () => {
  it("theta-gang: most trades are options sold to open", () => {
    expect(archetypeOf(recapInput({ transactions: [sto("SPY", at(0)), sto("SPY", at(1)), sto("QQQ", at(2)), buy("AAPL", at(3))] }))).toBe(
      "theta-gang",
    );
  });

  it("lotto-desk: most trades are options bought to open", () => {
    expect(archetypeOf(recapInput({ transactions: [bto("TSLA", at(0)), bto("AMD", at(1)), bto("NVDA", at(2)), buy("AAPL", at(3))] }))).toBe(
      "lotto-desk",
    );
  });

  it("ipo-tourist: bought ANT on listing day", () => {
    expect(archetypeOf(recapInput({ transactions: [buy("ANT", "2026-11-19T15:00:00Z")] }))).toBe("ipo-tourist");
  });

  it("knife-catcher: an outsized share of buys in Mar 30-31 or Nov 5-20", () => {
    const window = ["2026-03-30", "2026-03-31", "2026-11-10", "2026-11-12", "2026-11-20"].map((d, i) => buy(["AAPL", "MSFT", "KO", "PEP", "JNJ"][i], `${d}T15:00:00Z`));
    const elsewhere = [0, 1, 2, 3, 4].map((i) => buy(["XOM", "CVX", "T", "VZ", "IBM"][i], at(i * 20)));
    expect(archetypeOf(recapInput({ transactions: [...window, ...elsewhere] }))).toBe("knife-catcher");
  });

  it("human-algo: 200+ trades", () => {
    const symbols = ["AAPL", "MSFT", "KO", "PEP", "JNJ"];
    expect(archetypeOf(recapInput({ transactions: Array.from({ length: 200 }, (_, i) => buy(symbols[i % 5], at(i))) }))).toBe("human-algo");
  });

  it("scalper: most sells within three days of the buy", () => {
    const flips = ["AAPL", "MSFT", "KO", "PEP"].flatMap((s, i) => [buy(s, at(i * 10)), sell(s, at(i * 10 + 2))]);
    expect(archetypeOf(recapInput({ transactions: flips }))).toBe("scalper");
  });

  it("full-port: one ticker is half or more of trades, ticker in the name", () => {
    const stats = computeRecap(
      recapInput({ transactions: [buy("NVDA", at(0)), buy("NVDA", at(1)), buy("AAPL", at(2)), buy("MSFT", at(3))] }),
    );
    expect(stats.archetype).toEqual({ id: "full-port", name: "Full Port: NVDA", ticker: "NVDA" });
  });

  it("human-etf: 30+ different tickers", () => {
    expect(archetypeOf(recapInput({ transactions: Array.from({ length: 30 }, (_, i) => buy(`T${i}`, at(i * 3))) }))).toBe("human-etf");
  });

  it("dca-bot: recurring buys dominate", () => {
    expect(archetypeOf(recapInput({ transactions: [...monthly("VOO", "03"), ...monthly("QQQ", "03"), ...monthly("VTI", "04")] }))).toBe(
      "dca-bot",
    );
  });

  it("dividend-aristocrat: dividends in nine or more months, few trades", () => {
    const months = ["01", "02", "03", "04", "05", "06", "07", "08", "09"];
    const dividends = months.map((m) => txn("DIVIDEND", "O", `2026-${m}-15`, { amount: 10 }));
    expect(archetypeOf(recapInput({ positions: [position("O", 5000)], transactions: dividends }))).toBe("dividend-aristocrat");
  });

  it("dry-powder: mostly cash", () => {
    expect(archetypeOf(recapInput({ accounts: [account({ cash: [cash(9000)] })], positions: [position("AAPL", 1000)] }))).toBe("dry-powder");
  });

  it("new-listing: started in the second half of 2026", () => {
    expect(
      archetypeOf(recapInput({ accounts: [account({ firstTransactionDate: "2026-07-01" })], positions: [position("AAPL", 1000)] })),
    ).toBe("new-listing");
  });

  it("diamond-hands: no sells, and the holdings-mode default", () => {
    expect(archetypeOf(recapInput({ transactions: [buy("AAPL", at(0)), buy("MSFT", at(5))] }))).toBe("diamond-hands");
    expect(archetypeOf(recapInput({ positions: [position("AAPL", 1000)] }))).toBe("diamond-hands");
  });

  it("retail-flow: the fallback", () => {
    const tx = [buy("AAPL", at(0)), buy("MSFT", at(10)), buy("TSLA", at(20)), buy("KO", at(30)), sell("AAPL", at(60)), buy("PEP", at(70))];
    expect(archetypeOf(recapInput({ transactions: tx }))).toBe("retail-flow");
  });
});

describe("archetypes: order decides ties", () => {
  it("theta-gang beats human-algo", () => {
    expect(archetypeOf(recapInput({ transactions: Array.from({ length: 250 }, (_, i) => sto("SPY", at(i))) }))).toBe("theta-gang");
  });

  it("lotto-desk beats ipo-tourist", () => {
    const tx = [bto("SPCX", "2026-06-12T15:00:00Z"), bto("SPCX", "2026-06-12T16:00:00Z"), bto("SPCX", "2026-06-12T17:00:00Z")];
    expect(archetypeOf(recapInput({ transactions: tx }))).toBe("lotto-desk");
  });

  it("ipo-tourist beats knife-catcher (Nov 19 is inside the Nov 5-20 window)", () => {
    const tx = [buy("ANT", "2026-11-19T15:00:00Z"), buy("AAPL", "2026-11-06T15:00:00Z"), buy("MSFT", "2026-11-09T15:00:00Z")];
    expect(archetypeOf(recapInput({ transactions: tx }))).toBe("ipo-tourist");
  });

  it("knife-catcher beats human-algo", () => {
    const days = weekdays("2026-11-05", "2026-11-20");
    const symbols = ["AAPL", "MSFT", "KO", "PEP", "JNJ"];
    expect(archetypeOf(recapInput({ transactions: Array.from({ length: 220 }, (_, i) => buy(symbols[i % 5], `${days[i % days.length]}T15:00:00Z`)) }))).toBe(
      "knife-catcher",
    );
  });

  it("human-algo beats scalper", () => {
    const symbols = ["AAPL", "MSFT", "KO", "PEP", "JNJ"];
    const tx = Array.from({ length: 100 }, (_, i) => [buy(symbols[i % 5], at(i)), sell(symbols[i % 5], at(i))]).flat();
    expect(archetypeOf(recapInput({ transactions: tx }))).toBe("human-algo");
  });

  it("scalper beats full-port", () => {
    const tx = [0, 10, 20, 30].flatMap((d) => [buy("NVDA", at(d)), sell("NVDA", at(d + 1))]);
    expect(archetypeOf(recapInput({ transactions: tx }))).toBe("scalper");
  });

  it("dca-bot beats full-port", () => {
    expect(archetypeOf(recapInput({ transactions: monthly("VOO", "03") }))).toBe("dca-bot");
  });

  it("full-port beats human-etf", () => {
    const tx = [...Array.from({ length: 60 }, (_, i) => buy("NVDA", at(i))), ...Array.from({ length: 30 }, (_, i) => buy(`T${i}`, at(i)))];
    expect(archetypeOf(recapInput({ transactions: tx }))).toBe("full-port");
  });

  it("human-etf beats dry-powder", () => {
    const tx = Array.from({ length: 30 }, (_, i) => buy(`T${i}`, at(i * 3)));
    expect(archetypeOf(recapInput({ accounts: [account({ cash: [cash(9000)] })], positions: [position("AAPL", 1000)], transactions: tx }))).toBe(
      "human-etf",
    );
  });

  it("dca-bot beats dry-powder", () => {
    const tx = [...monthly("VOO", "03"), ...monthly("QQQ", "03"), ...monthly("VTI", "04")];
    expect(archetypeOf(recapInput({ accounts: [account({ cash: [cash(90000)] })], positions: [position("VOO", 1000)], transactions: tx }))).toBe(
      "dca-bot",
    );
  });

  it("dividend-aristocrat beats dry-powder", () => {
    const dividends = ["01", "02", "03", "04", "05", "06", "07", "08", "09"].map((m) => txn("DIVIDEND", "O", `2026-${m}-15`, { amount: 10 }));
    expect(
      archetypeOf(recapInput({ accounts: [account({ cash: [cash(90000)] })], positions: [position("O", 5000)], transactions: dividends })),
    ).toBe("dividend-aristocrat");
  });

  it("dry-powder beats new-listing", () => {
    expect(
      archetypeOf(recapInput({ accounts: [account({ firstTransactionDate: "2026-08-01", cash: [cash(9000)] })], positions: [position("AAPL", 1000)] })),
    ).toBe("dry-powder");
  });

  it("new-listing beats diamond-hands", () => {
    expect(
      archetypeOf(recapInput({ accounts: [account({ firstTransactionDate: "2026-08-01" })], transactions: [buy("AAPL", "2026-08-03T15:00:00Z")] })),
    ).toBe("new-listing");
  });
});
