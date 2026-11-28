import type {
  AccountSnapshot,
  CashBalance,
  InstrumentKind,
  OptionDetails,
  Position,
  QuizAnswers,
  RecapInput,
  Txn,
} from "@/lib/contracts";

/**
 * Builders for tests and the demo generator (`src/lib/demo`). They keep test inputs short:
 * every field has a sensible default and only what a case is about is spelled out.
 */

export function account(over: Partial<AccountSnapshot> = {}): AccountSnapshot {
  return {
    id: "acct-1",
    isPaper: false,
    initialSyncCompleted: true,
    firstTransactionDate: "2019-04-02",
    lastSyncedDate: "2026-11-27",
    historyUnavailable: false,
    cash: [],
    ...over,
  };
}

let txnSeq = 0;

export interface TxnOpts {
  /** Fixed id; otherwise a running counter. */
  id?: string;
  accountId?: string;
  units?: number | null;
  price?: number | null;
  amount?: number | null;
  fee?: number | null;
  currency?: string | null;
  kind?: InstrumentKind;
  option?: Partial<OptionDetails> & { optionType: "CALL" | "PUT" };
}

/** A transaction. `date` may be a bare YYYY-MM-DD (stored as midnight UTC, i.e. date-only) or a full ISO time. */
export function txn(type: string, symbol: string | null, date: string, opts: TxnOpts = {}): Txn {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00Z` : date;
  const kind: InstrumentKind = opts.option ? "option" : (opts.kind ?? "stock");
  const option: OptionDetails | undefined = opts.option
    ? {
        underlying: symbol ?? "",
        strike: 100,
        expiration: "2026-12-18",
        multiplier: 100,
        ...opts.option,
      }
    : undefined;
  const units = opts.units === undefined ? 1 : opts.units;
  const price = opts.price === undefined ? 100 : opts.price;
  const amount =
    opts.amount === undefined
      ? units != null && price != null
        ? units * price * (option ? option.multiplier : 1)
        : null
      : opts.amount;
  txnSeq += 1;
  return {
    id: opts.id ?? `t${txnSeq}`,
    accountId: opts.accountId ?? "acct-1",
    type,
    date: iso,
    instrument: symbol == null ? null : { kind, symbol, option },
    units,
    price,
    amount,
    fee: opts.fee === undefined ? null : opts.fee,
    currency: opts.currency === undefined ? "USD" : opts.currency,
  };
}

export function position(
  symbol: string,
  marketValue: number | null,
  over: Partial<Position> & { kind?: InstrumentKind } = {},
): Position {
  const { kind, ...rest } = over;
  return {
    accountId: "acct-1",
    instrument: { kind: kind ?? "stock", symbol },
    units: 10,
    price: marketValue == null ? null : marketValue / 10,
    marketValue,
    currency: "USD",
    ...rest,
  };
}

export function cash(amount: number, currency = "USD"): CashBalance {
  return { currency, amount };
}

export function recapInput(over: Partial<RecapInput> = {}): RecapInput {
  return {
    year: 2026,
    asOf: "2026-11-27",
    accounts: [account()],
    positions: [],
    transactions: [],
    quiz: null as QuizAnswers | null,
    ...over,
  };
}

/** Every weekday between two dates inclusive, YYYY-MM-DD. */
export function weekdays(from: string, to: string): string[] {
  const out: string[] = [];
  const end = Date.parse(`${to}T00:00:00Z`);
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= end; t += 86_400_000) {
    const d = new Date(t);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}
