import type { SnapTradeApi } from "./client";
import type { TokenSet } from "./oauth";
import type { RawAccount, RawActivity, RawInstrument, RawPosition } from "./types";

/**
 * Synthetic SnapTrade for local development without credentials (see
 * `isMockSnapTrade`). One real account whose first sync finishes
 * `syncAfterMs` after sign-in, so the holdings-first wait is visible, and one
 * paper account that must be left out. Shapes follow the real API, decimal
 * strings included.
 */

export const MOCK_REAL_ACCOUNT = "00000000-0000-4000-8000-000000000001";
export const MOCK_PAPER_ACCOUNT = "00000000-0000-4000-8000-000000000002";

export function mockTokens(now: number): TokenSet {
  return {
    accessToken: `mock-access-${now}`,
    refreshToken: `mock-refresh-${now}`,
    expiresAt: now + 60 * 60 * 1000,
    scope: "read",
  };
}

const stock = (symbol: string, kind = "stock"): RawInstrument => ({ kind, id: symbol, symbol, raw_symbol: symbol });

function option(underlying: string, type: "CALL" | "PUT", strike: number, expiration: string): RawInstrument {
  const ymd = expiration.slice(2).replace(/-/g, "");
  const occ = `${underlying.padEnd(6)}${ymd}${type[0]}${String(strike * 1000).padStart(8, "0")}`;
  return {
    kind: "option",
    id: occ,
    symbol: occ,
    option_type: type,
    strike_price: String(strike),
    expiration_date: expiration,
    multiplier: "100",
    underlying: stock(underlying),
  };
}

const usd = { kind: "cash" as const, code: "USD" };

function trade(
  id: number,
  date: string,
  type: string,
  instrument: RawInstrument,
  units: number,
  price: number,
  fee = 0,
): RawActivity {
  const multiplier = instrument.kind === "option" ? 100 : 1;
  const sign = type.startsWith("BUY") ? -1 : 1;
  return {
    transaction_id: `mock-${id}`,
    type,
    date: `${date}T15:${String(id % 60).padStart(2, "0")}:00Z`,
    instrument,
    priced_in: usd,
    amount: (sign * units * price * multiplier).toFixed(2),
    price: price.toFixed(2),
    units: units.toString(),
    fee: fee.toFixed(2),
  };
}

function buildActivities(): RawActivity[] {
  const out: RawActivity[] = [];
  let id = 1;
  // Monthly VOO buys around the 3rd: the autopilot pattern.
  for (let m = 1; m <= 11; m++) {
    out.push(trade(id++, `2026-${String(m).padStart(2, "0")}-03`, "BUY", stock("VOO", "etf"), 2, 480 + m * 4));
  }
  const rows: [string, string, RawInstrument, number, number, number?][] = [
    ["2026-01-12", "BUY", stock("NVDA"), 10, 140, 0],
    ["2026-02-18", "SELL", stock("NVDA"), 5, 152],
    ["2026-03-30", "BUY", stock("NVDA"), 8, 118],
    ["2026-03-31", "BUY", stock("AMD"), 15, 96, 1],
    ["2026-04-14", "SELL", stock("AMD"), 15, 104],
    ["2026-06-12", "BUY", stock("SPCX"), 6, 158],
    ["2026-07-20", "BUY_TO_OPEN", option("NVDA", "CALL", 180, "2026-07-24"), 2, 1.35, 1.3],
    ["2026-07-23", "SELL_TO_CLOSE", option("NVDA", "CALL", 180, "2026-07-24"), 2, 2.1, 1.3],
    ["2026-09-08", "SELL_TO_OPEN", option("AMD", "PUT", 90, "2026-09-18"), 1, 1.8, 0.65],
    ["2026-11-05", "BUY", stock("NVDA"), 6, 161],
    ["2026-11-05", "BUY", stock("AMD"), 10, 102],
    ["2026-11-19", "BUY", stock("ANT"), 12, 111.5],
    ["2026-11-20", "SELL", stock("SPCX"), 3, 171],
  ];
  for (const [date, type, instrument, units, price, fee] of rows) {
    out.push(trade(id++, date, type, instrument, units, price, fee ?? 0));
  }
  for (const date of ["2026-03-27", "2026-06-26", "2026-09-25"]) {
    out.push({
      transaction_id: `mock-${id++}`,
      type: "DIVIDEND",
      date: `${date}T00:00:00Z`,
      instrument: stock("VOO", "etf"),
      priced_in: usd,
      amount: "14.20",
      price: null,
      units: "0",
      fee: "0",
    });
  }
  out.push({
    transaction_id: `mock-${id++}`,
    type: "FEE",
    date: "2026-08-01T00:00:00Z",
    instrument: null,
    priced_in: usd,
    amount: "-4.99",
    price: null,
    units: "0",
    fee: "0",
  });
  // Most recent first, as the real endpoint returns them.
  return out.sort((a, b) => (a.date < b.date ? 1 : -1));
}

const POSITIONS: RawPosition[] = [
  { instrument: stock("VOO", "etf"), units: "22", price: "531.20", currency: "USD" },
  { instrument: stock("NVDA"), units: "19", price: "176.40", currency: "USD" },
  { instrument: stock("AMD"), units: "10", price: "108.10", currency: "USD" },
  { instrument: stock("SPCX"), units: "3", price: "168.00", currency: "USD" },
  { instrument: stock("ANT"), units: "12", price: "99.30", currency: "USD" },
  { instrument: option("AMD", "PUT", 90, "2026-12-18"), units: "-1", price: "0.45", currency: "USD" },
  { instrument: { kind: "cash", code: "USD" }, units: "812.44", price: "1", currency: "USD" },
];

export class MockSnapTrade implements SnapTradeApi {
  constructor(
    private readonly signedInAt: number,
    private readonly now: () => number = Date.now,
    private readonly syncAfterMs = 20_000,
  ) {}

  async listAccounts(): Promise<RawAccount[]> {
    const synced = this.now() - this.signedInAt >= this.syncAfterMs;
    return [
      {
        kind: "investment",
        id: MOCK_REAL_ACCOUNT,
        status: "open",
        is_paper: false,
        sync_status: {
          transactions: {
            initial_sync_completed: synced,
            first_transaction_date: "2023-04-11",
            last_successful_sync: synced ? "2026-11-27" : null,
          },
        },
      },
      {
        kind: "investment",
        id: MOCK_PAPER_ACCOUNT,
        status: "open",
        is_paper: true,
        sync_status: { transactions: { initial_sync_completed: true, first_transaction_date: "2026-02-01" } },
      },
    ];
  }

  async getPositions(accountId: string): Promise<RawPosition[]> {
    return accountId === MOCK_REAL_ACCOUNT ? POSITIONS : [];
  }

  async getTransactions(accountId: string, range: { startDate: string; endDate: string }): Promise<RawActivity[]> {
    if (accountId !== MOCK_REAL_ACCOUNT) return [];
    // Nothing arrives before the first sync finishes, so the mock still exercises the wait.
    if (this.now() - this.signedInAt < this.syncAfterMs) return [];
    return buildActivities().filter((a) => a.date.slice(0, 10) >= range.startDate && a.date.slice(0, 10) <= range.endDate);
  }
}
