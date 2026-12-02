import type {
  AccountSnapshot,
  CashBalance,
  Instrument,
  InstrumentKind,
  Position,
  Txn,
} from "@/lib/contracts";
import { historySync } from "./sync";
import type { Decimal, RawAccount, RawActivity, RawInstrument, RawPosition } from "./types";

/**
 * SnapTrade responses -> `RecapInput` parts (src/lib/contracts/input.ts).
 * Decimal strings become numbers, options are attributed to the underlying,
 * and no name, number or institution is ever copied across.
 */

export function parseDecimal(value: Decimal): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

const KIND_MAP: Record<string, InstrumentKind> = {
  stock: "stock",
  adr: "stock",
  preferred_stock: "stock",
  etf: "etf",
  option: "option",
  crypto: "crypto",
  mutualfund: "fund",
  cef: "fund",
};

/** OCC symbols start with the root padded to six characters: "AAPL  261218C00240000". */
export function occRoot(symbol: string | undefined): string | null {
  if (!symbol) return null;
  const match = /^([A-Z0-9.\-/ ]{1,6}?)\s*\d{6}[CP]\d{8}$/.exec(symbol.trim().toUpperCase());
  return match ? match[1].trim() : null;
}

function cleanSymbol(s: string | undefined | null): string | null {
  const t = s?.trim();
  return t ? t.toUpperCase() : null;
}

/** Returns null for cash and for anything without a usable symbol. */
export function mapInstrument(raw: RawInstrument | null | undefined): Instrument | null {
  if (!raw || raw.kind === "cash") return null;

  if (raw.kind === "option") {
    const underlying =
      cleanSymbol(raw.underlying?.symbol) ?? cleanSymbol(raw.underlying?.raw_symbol) ?? occRoot(raw.symbol);
    if (!underlying) return null;
    return {
      kind: "option",
      symbol: underlying,
      option: {
        underlying,
        optionType: raw.option_type === "PUT" ? "PUT" : "CALL",
        strike: parseDecimal(raw.strike_price) ?? 0,
        expiration: (raw.expiration_date ?? "").slice(0, 10),
        multiplier: parseDecimal(raw.multiplier) ?? 100,
      },
    };
  }

  const symbol = cleanSymbol(raw.symbol) ?? cleanSymbol(raw.raw_symbol);
  if (!symbol) return null;
  return { kind: KIND_MAP[raw.kind] ?? "other", symbol };
}

export function mapCash(positions: RawPosition[]): CashBalance[] {
  const byCurrency = new Map<string, number>();
  for (const p of positions) {
    if (p.instrument?.kind !== "cash") continue;
    const currency = cleanSymbol(p.instrument.code) ?? cleanSymbol(p.currency);
    const units = parseDecimal(p.units);
    if (!currency || units === null) continue;
    const amount = units * (parseDecimal(p.price) ?? 1);
    byCurrency.set(currency, (byCurrency.get(currency) ?? 0) + amount);
  }
  return [...byCurrency].map(([currency, amount]) => ({ currency, amount }));
}

export function mapPositions(accountId: string, positions: RawPosition[]): Position[] {
  const out: Position[] = [];
  for (const p of positions) {
    const instrument = mapInstrument(p.instrument);
    const units = parseDecimal(p.units);
    if (!instrument || units === null || units === 0) continue;
    const price = parseDecimal(p.price);
    // `price` is per share; an option contract covers `multiplier` shares.
    const multiplier = instrument.option?.multiplier ?? 1;
    out.push({
      accountId,
      instrument,
      units,
      price,
      marketValue: price === null ? null : units * price * multiplier,
      currency: cleanSymbol(p.currency) ?? cleanSymbol(p.instrument.currency),
    });
  }
  return out;
}

/** ISO 8601 in UTC without milliseconds, so a date-only value reads `...T00:00:00Z`. */
export function toIsoUtc(value: string): string | null {
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toISOString().replace(".000Z", "Z");
}

export function mapActivity(accountId: string, a: RawActivity): Txn | null {
  const date = toIsoUtc(a.date);
  if (!date) return null;
  return {
    id: a.transaction_id ?? null,
    accountId,
    type: (a.type ?? "").trim().toUpperCase(),
    date,
    instrument: mapInstrument(a.instrument),
    units: parseDecimal(a.units),
    price: parseDecimal(a.price),
    amount: parseDecimal(a.amount),
    fee: parseDecimal(a.fee),
    currency: a.priced_in?.kind === "cash" ? cleanSymbol(a.priced_in.code) : null,
  };
}

/** Only investment accounts can hold positions; deposit, credit and loan accounts are not part of a recap. */
export function isInvestmentAccount(a: RawAccount): boolean {
  return a.kind === undefined || a.kind === "investment";
}

export function mapAccount(
  raw: RawAccount,
  extra: { historyUnavailable: boolean; cash: CashBalance[] },
): AccountSnapshot {
  const tx = raw.sync_status?.transactions ?? null;
  return {
    id: raw.id,
    isPaper: raw.is_paper === true,
    // False only while a first sync is running: a brokerage that reports no sync has nothing left to deliver.
    initialSyncCompleted: historySync(raw) !== "syncing",
    firstTransactionDate: tx?.first_transaction_date?.slice(0, 10) ?? null,
    lastSyncedDate: tx?.last_successful_sync?.slice(0, 10) ?? null,
    historyUnavailable: extra.historyUnavailable,
    cash: extra.cash,
  };
}
