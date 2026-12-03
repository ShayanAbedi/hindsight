/**
 * Normalized brokerage data. The data layer (`src/lib/snaptrade`) produces a
 * `RecapInput`; the stats engine (`src/lib/stats`) consumes it. Nothing here
 * carries account names, account numbers or the brokerage name.
 */

export const RECAP_YEAR = 2026 as const;

export type InstrumentKind = "stock" | "etf" | "option" | "crypto" | "fund" | "other";

export interface OptionDetails {
  /** Ticker of the underlying, e.g. "NVDA". */
  underlying: string;
  optionType: "CALL" | "PUT";
  strike: number;
  /** YYYY-MM-DD */
  expiration: string;
  multiplier: number;
}

export interface Instrument {
  kind: InstrumentKind;
  /** Display ticker. For an option this is the underlying's ticker. */
  symbol: string;
  option?: OptionDetails;
}

/** One SnapTrade transaction, numbers parsed from the API's decimal strings. */
export interface Txn {
  id: string | null;
  accountId: string;
  /** Raw SnapTrade type (BUY, SELL, BUY_TO_OPEN, DIVIDEND, REI, FEE, ...). Unmapped brokerage types pass through as-is. */
  type: string;
  /** ISO 8601 in UTC. A time of exactly 00:00:00Z means the brokerage gave a date only. */
  date: string;
  instrument: Instrument | null;
  units: number | null;
  price: number | null;
  amount: number | null;
  fee: number | null;
  /** ISO currency code that `amount`, `price` and `fee` are in; null when priced in crypto or unknown. */
  currency: string | null;
}

export interface Position {
  accountId: string;
  instrument: Instrument;
  units: number;
  price: number | null;
  marketValue: number | null;
  currency: string | null;
}

export interface CashBalance {
  currency: string;
  amount: number;
}

export interface AccountSnapshot {
  id: string;
  isPaper: boolean;
  /** `sync_status.transactions.initial_sync_completed` */
  initialSyncCompleted: boolean;
  /** `sync_status.transactions.first_transaction_date`, YYYY-MM-DD */
  firstTransactionDate: string | null;
  /** Last fully synced day, YYYY-MM-DD */
  lastSyncedDate: string | null;
  /** True when the transactions endpoint refused this account (403). */
  historyUnavailable: boolean;
  /**
   * True when the account has never synced history and has no transactions,
   * while other accounts have delivered theirs. It is counted in the notices
   * as an account without history, but is not treated as history that is
   * missing: one silent account does not strip the rest of the recap.
   */
  historySilent?: boolean;
  cash: CashBalance[];
}

export type MomentId =
  | "mar-low"
  | "spcx-listing"
  | "nov5-selloff"
  | "ant-listing"
  | "nov23-rebound"
  | "correction-window";

/** The three moments the quiz asks about, in order: the ones a slide can print a receipt for. */
export const QUIZ_MOMENTS = ["spcx-listing", "nov5-selloff", "ant-listing"] as const satisfies readonly MomentId[];

export type QuizChoice = "bought" | "sold" | "held" | "not-watching";
export type QuizAnswers = Partial<Record<(typeof QUIZ_MOMENTS)[number], QuizChoice>>;

export interface RecapInput {
  year: typeof RECAP_YEAR;
  /** Last day the data covers (yesterday, since history lags a day), YYYY-MM-DD. */
  asOf: string;
  /** Every account on the grant, paper accounts included and flagged. */
  accounts: AccountSnapshot[];
  /** Positions of real (non-paper) accounts only; of the paper accounts when the grant has no real account. */
  positions: Position[];
  /** 2026 transactions of those same accounts, any order. */
  transactions: Txn[];
  quiz: QuizAnswers | null;
}
