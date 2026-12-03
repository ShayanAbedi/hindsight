import { describe, expect, it, vi } from "vitest";
import type { SnapTradeApi } from "./client";
import { SnapTradeHttpError } from "./http";
import { fetchRecapInput, recapAccounts, recapAsOf, syncingAccounts } from "./input";
import { historySync } from "./sync";
import { mapAccount, mapActivity, mapInstrument, occRoot, parseDecimal, toIsoUtc } from "./map";
import { MockSnapTrade } from "./mock";
import type { RawAccount, RawActivity, RawPosition } from "./types";

const NOW = Date.parse("2026-11-28T17:00:00Z");

const account = (id: string, extra: Partial<RawAccount> & Record<string, unknown> = {}): RawAccount =>
  ({
    kind: "investment",
    id,
    is_paper: false,
    display_name: "Joint Brokerage ****8443",
    masked_account_number: "****8443",
    institution_name: "Big Broker Inc",
    sync_status: { transactions: { initial_sync_completed: true, first_transaction_date: "2024-02-03", last_successful_sync: "2026-11-27" } },
    ...extra,
  }) as RawAccount;

const nvdaCall = {
  kind: "option",
  id: "opt1",
  symbol: "NVDA  261218C00180000",
  option_type: "CALL" as const,
  strike_price: "180",
  expiration_date: "2026-12-18",
  multiplier: "100",
  underlying: { kind: "stock", id: "u1", symbol: "NVDA", raw_symbol: "NVDA" },
};

const activity = (over: Partial<RawActivity>): RawActivity => ({
  transaction_id: "t1",
  type: "BUY",
  date: "2026-03-02T15:04:05Z",
  instrument: { kind: "stock", id: "s1", symbol: "AAPL", raw_symbol: "AAPL" },
  priced_in: { kind: "cash", code: "USD" },
  amount: "-1234.50",
  price: "246.90",
  units: "5",
  fee: "0.65",
  ...over,
});

function fakeApi(opts: {
  accounts: RawAccount[];
  positions?: Record<string, RawPosition[]>;
  activities?: Record<string, RawActivity[] | Error>;
}): SnapTradeApi & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    listAccounts: vi.fn(async () => opts.accounts),
    getPositions: vi.fn(async (id: string) => {
      calls.push(`positions:${id}`);
      return opts.positions?.[id] ?? [];
    }),
    getTransactions: vi.fn(async (id: string) => {
      calls.push(`transactions:${id}`);
      const a = opts.activities?.[id] ?? [];
      if (a instanceof Error) throw a;
      return a;
    }),
  };
}

describe("mapping helpers", () => {
  it("parses decimal strings", () => {
    expect(parseDecimal("-1234.50")).toBe(-1234.5);
    expect(parseDecimal("0")).toBe(0);
    expect(parseDecimal(7)).toBe(7);
    expect(parseDecimal(null)).toBeNull();
    expect(parseDecimal("")).toBeNull();
    expect(parseDecimal("n/a")).toBeNull();
  });

  it("keeps a date-only timestamp at midnight UTC without milliseconds", () => {
    expect(toIsoUtc("2026-03-02")).toBe("2026-03-02T00:00:00Z");
    expect(toIsoUtc("2026-03-02T10:04:05-05:00")).toBe("2026-03-02T15:04:05Z");
    expect(toIsoUtc("garbage")).toBeNull();
  });

  it("attributes an option to its underlying", () => {
    expect(mapInstrument(nvdaCall)).toEqual({
      kind: "option",
      symbol: "NVDA",
      option: { underlying: "NVDA", optionType: "CALL", strike: 180, expiration: "2026-12-18", multiplier: 100 },
    });
  });

  it("falls back to the OCC root when the underlying is missing", () => {
    expect(occRoot("SPY   261218P00500000")).toBe("SPY");
    expect(mapInstrument({ ...nvdaCall, underlying: null, option_type: "PUT" })?.symbol).toBe("NVDA");
  });

  it("maps instrument kinds and drops cash", () => {
    expect(mapInstrument({ kind: "etf", symbol: "voo" })).toEqual({ kind: "etf", symbol: "VOO" });
    expect(mapInstrument({ kind: "adr", symbol: "TSM" })?.kind).toBe("stock");
    expect(mapInstrument({ kind: "mutualfund", symbol: "VTSAX" })?.kind).toBe("fund");
    expect(mapInstrument({ kind: "crypto", symbol: "BTC" })?.kind).toBe("crypto");
    expect(mapInstrument({ kind: "bond", symbol: "912828XX" })?.kind).toBe("other");
    expect(mapInstrument({ kind: "cash", code: "USD" })).toBeNull();
  });

  it("maps an activity: numbers, upper-case type, currency from priced_in", () => {
    expect(mapActivity("acc-1", activity({ type: "buy" }))).toEqual({
      id: "t1",
      accountId: "acc-1",
      type: "BUY",
      date: "2026-03-02T15:04:05Z",
      instrument: { kind: "stock", symbol: "AAPL" },
      units: 5,
      price: 246.9,
      amount: -1234.5,
      fee: 0.65,
      currency: "USD",
    });
  });

  it("leaves currency null for crypto-priced activity and passes unknown types through", () => {
    const t = mapActivity("a", activity({ priced_in: { kind: "crypto", symbol: "BTC" }, type: "WEIRD_BROKER_TYPE" }));
    expect(t?.currency).toBeNull();
    expect(t?.type).toBe("WEIRD_BROKER_TYPE");
  });
});

describe("recapAsOf", () => {
  it("is yesterday in New York, inside 2026", () => {
    expect(recapAsOf(NOW)).toBe("2026-11-27");
    // 02:00 UTC on Nov 28 is still Nov 27 in New York, so yesterday is Nov 26.
    expect(recapAsOf(Date.parse("2026-11-28T02:00:00Z"))).toBe("2026-11-26");
    expect(recapAsOf(Date.parse("2027-02-01T12:00:00Z"))).toBe("2026-12-31");
  });
});

describe("fetchRecapInput", () => {
  it("builds RecapInput across accounts, with options on the underlying", async () => {
    const api = fakeApi({
      accounts: [account("a1"), account("a2")],
      positions: {
        a1: [
          { instrument: { kind: "stock", symbol: "AAPL" }, units: "10", price: "250.5", currency: "USD" },
          { instrument: nvdaCall, units: "2", price: "3.10", currency: "USD" },
          { instrument: { kind: "cash", code: "USD" }, units: "100.25", price: "1", currency: "USD" },
          { instrument: { kind: "stock", symbol: "ZERO" }, units: "0", price: "1", currency: "USD" },
        ],
      },
      activities: {
        a1: [activity({}), activity({ transaction_id: "t2", type: "BUY_TO_OPEN", instrument: nvdaCall, units: "2", price: "2.5", amount: "-500" })],
        a2: [activity({ transaction_id: "t3", type: "DIVIDEND", date: "2026-06-30", instrument: { kind: "etf", symbol: "VOO" }, amount: "12.34", price: null, units: "0", fee: "0" })],
      },
    });
    const input = await fetchRecapInput(api, { now: NOW, quiz: { "nov5-selloff": "held" }, history: true });

    expect(input.year).toBe(2026);
    expect(input.asOf).toBe("2026-11-27");
    expect(input.quiz).toEqual({ "nov5-selloff": "held" });
    expect(input.accounts).toEqual([
      { id: "a1", isPaper: false, initialSyncCompleted: true, firstTransactionDate: "2024-02-03", lastSyncedDate: "2026-11-27", historyUnavailable: false, cash: [{ currency: "USD", amount: 100.25 }] },
      { id: "a2", isPaper: false, initialSyncCompleted: true, firstTransactionDate: "2024-02-03", lastSyncedDate: "2026-11-27", historyUnavailable: false, cash: [] },
    ]);
    expect(input.positions).toEqual([
      { accountId: "a1", instrument: { kind: "stock", symbol: "AAPL" }, units: 10, price: 250.5, marketValue: 2505, currency: "USD" },
      {
        accountId: "a1",
        instrument: mapInstrument(nvdaCall),
        units: 2,
        price: 3.1,
        marketValue: 620,
        currency: "USD",
      },
    ]);
    expect(input.transactions.map((t) => [t.accountId, t.type, t.instrument?.symbol, t.instrument?.kind])).toEqual([
      ["a1", "BUY", "AAPL", "stock"],
      ["a1", "BUY_TO_OPEN", "NVDA", "option"],
      ["a2", "DIVIDEND", "VOO", "etf"],
    ]);
    expect(input.transactions[2].date).toBe("2026-06-30T00:00:00Z");
  });

  it("flags paper accounts and never fetches their positions or history", async () => {
    const api = fakeApi({
      accounts: [account("real"), account("paper", { is_paper: true })],
      positions: { real: [{ instrument: { kind: "stock", symbol: "AAPL" }, units: "1", price: "1" }], paper: [{ instrument: { kind: "stock", symbol: "TSLA" }, units: "1", price: "1" }] },
      activities: { real: [activity({})], paper: [activity({ transaction_id: "p1" })] },
    });
    const input = await fetchRecapInput(api, { now: NOW, quiz: null, history: true });
    expect(input.accounts.map((a) => [a.id, a.isPaper])).toEqual([["real", false], ["paper", true]]);
    expect(api.calls).toEqual(["positions:real", "transactions:real"]);
    expect(input.positions.every((p) => p.accountId === "real")).toBe(true);
    expect(input.transactions.map((t) => t.id)).toEqual(["t1"]);
  });

  it("pulls paper accounts when the grant has no real account", async () => {
    const api = fakeApi({
      accounts: [account("paper", { is_paper: true })],
      positions: { paper: [{ instrument: { kind: "stock", symbol: "TSLA" }, units: "1", price: "1" }] },
      activities: { paper: [activity({ transaction_id: "p1" })] },
    });
    const input = await fetchRecapInput(api, { now: NOW, quiz: null, history: true });
    expect(input.accounts.map((a) => [a.id, a.isPaper])).toEqual([["paper", true]]);
    expect(api.calls).toEqual(["positions:paper", "transactions:paper"]);
    expect(input.positions.map((p) => p.accountId)).toEqual(["paper"]);
    expect(input.transactions.map((t) => t.id)).toEqual(["p1"]);
  });

  it("marks an account historyUnavailable on 403 and carries on", async () => {
    const api = fakeApi({
      accounts: [account("locked"), account("open")],
      positions: { locked: [{ instrument: { kind: "etf", symbol: "VOO" }, units: "3", price: "500" }] },
      activities: { locked: new SnapTradeHttpError(403, "/accounts/locked/transactions", { default_code: 1066 }), open: [activity({})] },
    });
    const input = await fetchRecapInput(api, { now: NOW, quiz: null, history: true });
    expect(input.accounts.find((a) => a.id === "locked")?.historyUnavailable).toBe(true);
    expect(input.accounts.find((a) => a.id === "open")?.historyUnavailable).toBe(false);
    expect(input.positions).toHaveLength(1);
    expect(input.transactions).toHaveLength(1);
  });

  it("does not swallow other errors", async () => {
    const api = fakeApi({ accounts: [account("a")], activities: { a: new SnapTradeHttpError(500, "/x", null) } });
    await expect(fetchRecapInput(api, { now: NOW, quiz: null, history: true })).rejects.toBeInstanceOf(SnapTradeHttpError);
  });

  it("skips history for the holdings-first partial", async () => {
    const api = fakeApi({ accounts: [account("a")], activities: { a: [activity({})] } });
    const input = await fetchRecapInput(api, { now: NOW, quiz: null, history: false });
    expect(api.calls).toEqual(["positions:a"]);
    expect(input.transactions).toEqual([]);
  });

  it("leaves out non-investment accounts and drops anything before 2026", async () => {
    const api = fakeApi({
      accounts: [account("inv"), account("bank", { kind: "deposit" })],
      activities: { inv: [activity({ date: "2025-12-31T23:59:59Z" }), activity({ transaction_id: "ok" })] },
    });
    const input = await fetchRecapInput(api, { now: NOW, quiz: null, history: true });
    expect(input.accounts.map((a) => a.id)).toEqual(["inv"]);
    expect(input.transactions.map((t) => t.id)).toEqual(["ok"]);
  });

  it("keeps no account names, numbers or institution", async () => {
    const api = fakeApi({ accounts: [account("a")], activities: { a: [activity({})] } });
    const json = JSON.stringify(await fetchRecapInput(api, { now: NOW, quiz: null, history: true }));
    expect(json).not.toContain("8443");
    expect(json).not.toContain("Joint");
    expect(json).not.toContain("Big Broker");
  });

  it("lists the real accounts whose first history sync is still running", () => {
    const unsynced = account("b", { sync_status: { transactions: { initial_sync_completed: false } } });
    expect(syncingAccounts([account("a"), unsynced]).map((x) => x.id)).toEqual(["b"]);
    expect(syncingAccounts([account("a"), { ...unsynced, is_paper: true }])).toEqual([]);
    expect(syncingAccounts([account("a"), { ...unsynced, kind: "deposit" }])).toEqual([]);
    // With no real account, the paper accounts are the ones the recap waits on.
    expect(syncingAccounts([{ ...unsynced, is_paper: true }]).map((x) => x.id)).toEqual(["b"]);
  });

  it("recaps the real accounts, or the paper ones when there is no real account", () => {
    const paper = account("p", { is_paper: true });
    expect(recapAccounts([account("a"), paper]).map((x) => x.id)).toEqual(["a"]);
    expect(recapAccounts([paper]).map((x) => x.id)).toEqual(["p"]);
    expect(recapAccounts([{ ...paper, kind: "deposit" }])).toEqual([]);
  });

  it("reads an account's history sync: done, syncing, or not reported", () => {
    const tx = (transactions: unknown) => account("a", { sync_status: { transactions } as RawAccount["sync_status"] });
    expect(historySync(tx({ initial_sync_completed: true }))).toBe("done");
    // A sync that has finished once means the first one is over, even if the flag was never raised.
    expect(historySync(tx({ initial_sync_completed: false, last_successful_sync: "2026-11-27" }))).toBe("done");
    expect(historySync(tx({ initial_sync_completed: false }))).toBe("syncing");
    expect(historySync(tx({ initial_sync_completed: false, last_successful_sync: null, first_transaction_date: "2026-01-05" }))).toBe("syncing");
    // Nothing reported is nothing to wait for.
    expect(historySync(tx({}))).toBe("unreported");
    expect(historySync(tx(null))).toBe("unreported");
    expect(historySync(account("a", { sync_status: null }))).toBe("unreported");
    expect(historySync(account("a", { sync_status: undefined }))).toBe("unreported");
  });

  it("only calls an account's history unfinished while its first sync is running", () => {
    const snap = (sync_status: RawAccount["sync_status"]) => mapAccount(account("a", { sync_status }), { historyUnavailable: false, cash: [] });
    expect(snap({ transactions: { initial_sync_completed: false } }).initialSyncCompleted).toBe(false);
    expect(snap({ transactions: { initial_sync_completed: true } }).initialSyncCompleted).toBe(true);
    expect(snap({ transactions: { initial_sync_completed: false, last_successful_sync: "2026-11-27" } }).initialSyncCompleted).toBe(true);
    expect(snap(null).initialSyncCompleted).toBe(true);
    expect(snap({ transactions: null }).initialSyncCompleted).toBe(true);
  });

  it("builds from the mock without errors", async () => {
    const mock = new MockSnapTrade(NOW - 60_000, () => NOW);
    const input = await fetchRecapInput(mock, { now: NOW, quiz: null, history: true });
    expect(input.accounts.map((a) => a.isPaper)).toEqual([false, true]);
    expect(input.transactions.length).toBeGreaterThan(20);
    expect(input.transactions.some((t) => t.instrument?.kind === "option" && t.instrument.symbol === "NVDA")).toBe(true);
  });
});
