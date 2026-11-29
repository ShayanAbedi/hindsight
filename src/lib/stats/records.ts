import type { Txn } from "@/lib/contracts";
import { newYorkHour, tradeDay } from "./dates";
import { CRYPTO_CURRENCIES } from "./thresholds";

/** Transaction types that are trades (docs/spec.md "Stats"). */
export const BUY_TYPES = new Set(["BUY", "BUY_TO_OPEN", "BUY_TO_CLOSE"]);
export const SELL_TYPES = new Set(["SELL", "SELL_TO_OPEN", "SELL_TO_CLOSE"]);
export const DIVIDEND_TYPES = new Set(["DIVIDEND", "SUBSTITUTE_DIVIDEND", "STOCK_DIVIDEND"]);
export const REINVESTMENT_TYPE = "REI";
export const FEE_TYPE = "FEE";

/** Fiat currency code, or null for crypto-priced or unknown. */
export function fiat(currency: string | null | undefined): string | null {
  if (!currency) return null;
  const code = currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code) || CRYPTO_CURRENCIES.has(code)) return null;
  return code;
}

export interface TradeRecord {
  /** Input order, for stable sorting. */
  seq: number;
  ms: number;
  day: string;
  type: string;
  side: "buy" | "sell";
  /** Underlying for options, upper-cased; null when the trade has no instrument. */
  ticker: string | null;
  isOption: boolean;
  optionType: "CALL" | "PUT" | null;
  expiration: string | null;
  /** Opening options trade: BUY_TO_OPEN / SELL_TO_OPEN, or a plain BUY on an option. */
  opening: "bto" | "sto" | null;
  /** Closing trade for round trips: SELL, SELL_TO_CLOSE (and a plain SELL on an option). */
  closingSell: boolean;
  /** Opening buy for round trips: BUY, BUY_TO_OPEN. */
  openingBuy: boolean;
  currency: string | null;
  /** Gross value, always positive; null when it cannot be known. */
  gross: number | null;
  fee: number;
  /** Units traded, positive; null when unknown. */
  units: number | null;
  /** New York hour 0-23; null for a date-only timestamp. */
  hour: number | null;
}

export interface CashRecord {
  seq: number;
  day: string;
  kind: "dividend" | "reinvestment" | "fee";
  ticker: string | null;
  currency: string | null;
  amount: number;
  /** Fee field on a dividend/reinvestment row. */
  fee: number;
}

function grossOf(t: Txn, multiplier: number): number | null {
  if (t.amount != null && Number.isFinite(t.amount) && t.amount !== 0) return Math.abs(t.amount);
  if (t.units != null && t.price != null && Number.isFinite(t.units * t.price)) {
    const v = Math.abs(t.units * t.price * multiplier);
    return v > 0 ? v : null;
  }
  return null;
}

function positiveFee(t: Txn): number {
  return t.fee != null && Number.isFinite(t.fee) ? Math.abs(t.fee) : 0;
}

/** Turns raw transactions into trade and cash records within [from, to]; everything else is dropped. */
export function toRecords(txns: Txn[], from: string, to: string): { trades: TradeRecord[]; cash: CashRecord[] } {
  const trades: TradeRecord[] = [];
  const cash: CashRecord[] = [];
  txns.forEach((t, seq) => {
    const type = (t.type ?? "").toUpperCase();
    const isBuy = BUY_TYPES.has(type);
    const isSell = SELL_TYPES.has(type);
    const isDividend = DIVIDEND_TYPES.has(type);
    if (!isBuy && !isSell && !isDividend && type !== REINVESTMENT_TYPE && type !== FEE_TYPE) return;
    const day = tradeDay(t.date);
    if (!day || day < from || day > to) return;
    const instrument = t.instrument;
    const option = instrument?.kind === "option" || instrument?.option ? instrument.option : undefined;
    const rawTicker = option?.underlying || instrument?.symbol || null;
    const ticker = rawTicker ? rawTicker.trim().toUpperCase() || null : null;
    const currency = fiat(t.currency);

    if (isBuy || isSell) {
      const isOption = instrument?.kind === "option" || !!instrument?.option;
      const opening: TradeRecord["opening"] = !isOption
        ? null
        : type === "BUY_TO_OPEN" || type === "BUY"
          ? "bto"
          : type === "SELL_TO_OPEN"
            ? "sto"
            : null;
      trades.push({
        seq,
        ms: Date.parse(t.date.length === 10 ? `${t.date}T00:00:00Z` : t.date),
        day,
        type,
        side: isBuy ? "buy" : "sell",
        ticker,
        isOption,
        optionType: option?.optionType ?? null,
        expiration: option?.expiration ?? null,
        opening,
        closingSell: type === "SELL" || type === "SELL_TO_CLOSE",
        openingBuy: type === "BUY" || type === "BUY_TO_OPEN",
        currency,
        gross: grossOf(t, isOption ? (option?.multiplier ?? 100) : 1),
        fee: positiveFee(t),
        units: t.units != null && Number.isFinite(t.units) && t.units !== 0 ? Math.abs(t.units) : null,
        hour: newYorkHour(t.date),
      });
      return;
    }

    const amount = t.amount != null && Number.isFinite(t.amount) ? Math.abs(t.amount) : 0;
    cash.push({
      seq,
      day,
      kind: isDividend ? "dividend" : type === REINVESTMENT_TYPE ? "reinvestment" : "fee",
      ticker,
      currency,
      amount,
      fee: positiveFee(t),
    });
  });
  trades.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.ms - b.ms || a.seq - b.seq));
  cash.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.seq - b.seq));
  return { trades, cash };
}
