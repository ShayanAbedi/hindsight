/**
 * The slices of SnapTrade's response shapes this app reads, from
 * https://docs.snaptrade.com/openapi.yaml. Decimal values arrive as strings.
 * Fields we never read (names, masked numbers, institution) are left out on
 * purpose so nothing downstream can pick them up.
 */

export type Decimal = string | number | null | undefined;

export interface RawSyncDates {
  initial_sync_completed?: boolean;
  last_successful_sync?: string | null;
  first_transaction_date?: string | null;
}

/** `ConnectionAccount` from `GET /accounts/all`, discriminated by `kind`. */
export interface RawAccount {
  kind?: "investment" | "deposit" | "line_of_credit" | "annuity" | "mortgage" | string;
  id: string;
  status?: "open" | "closed" | "archived" | "unavailable" | null;
  is_paper?: boolean;
  sync_status?: { transactions?: RawSyncDates | null } | null;
}

export interface RawAllAccountsResponse {
  results: RawAccount[];
}

export interface RawInstrument {
  kind: string;
  id?: string;
  symbol?: string;
  raw_symbol?: string;
  currency?: string | null;
  /** Cash instruments carry an ISO-4217 code instead of a symbol. */
  code?: string;
  option_type?: "CALL" | "PUT";
  strike_price?: Decimal;
  expiration_date?: string;
  multiplier?: Decimal;
  underlying?: RawInstrument | null;
  /** CFDs and tokenized assets. */
  underlying_instrument?: RawInstrument | null;
}

export interface RawPosition {
  instrument: RawInstrument;
  units?: Decimal;
  price?: Decimal;
  currency?: string | null;
  cash_equivalent?: boolean;
}

export interface RawPositionsResponse {
  results: RawPosition[];
  data_freshness?: { as_of: string };
}

/** `Activity` from `GET /accounts/{id}/transactions`. */
export interface RawActivity {
  transaction_id: string | null;
  type: string;
  date: string;
  instrument: RawInstrument | null;
  priced_in: { kind: "cash"; code: string } | { kind: "crypto"; symbol?: string } | null;
  amount: Decimal;
  price: Decimal;
  units: Decimal;
  fee: Decimal;
  fx_rate?: Decimal;
}

export interface RawTransactionsResponse {
  data: RawActivity[];
  pagination?: { offset?: number; limit?: number; total?: number };
}
