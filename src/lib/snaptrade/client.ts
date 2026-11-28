import { SnapTradeHttp } from "./http";
import type {
  RawAccount,
  RawActivity,
  RawAllAccountsResponse,
  RawPosition,
  RawPositionsResponse,
  RawTransactionsResponse,
} from "./types";

/** The three reads the recap needs. The real client and the mock both implement it. */
export interface SnapTradeApi {
  listAccounts(): Promise<RawAccount[]>;
  getPositions(accountId: string): Promise<RawPosition[]>;
  getTransactions(accountId: string, range: { startDate: string; endDate: string }): Promise<RawActivity[]>;
}

/** The transaction types the stats use (docs/spec.md, "Stats"); everything else is never fetched. */
export const TRANSACTION_TYPES = [
  "BUY",
  "SELL",
  "BUY_TO_OPEN",
  "BUY_TO_CLOSE",
  "SELL_TO_OPEN",
  "SELL_TO_CLOSE",
  "DIVIDEND",
  "SUBSTITUTE_DIVIDEND",
  "STOCK_DIVIDEND",
  "REI",
  "FEE",
] as const;

export const PAGE_LIMIT = 1000;
/** A safety stop: 50 pages is 50,000 transactions in one year. */
const MAX_PAGES = 50;

export class SnapTradeClient implements SnapTradeApi {
  constructor(private readonly http: SnapTradeHttp) {}

  async listAccounts(): Promise<RawAccount[]> {
    const body = await this.http.get<RawAllAccountsResponse | RawAccount[]>("/accounts/all");
    return Array.isArray(body) ? body : (body.results ?? []);
  }

  async getPositions(accountId: string): Promise<RawPosition[]> {
    const body = await this.http.get<RawPositionsResponse>(
      `/accounts/${encodeURIComponent(accountId)}/positions/all`,
      {},
      accountId,
    );
    return body.results ?? [];
  }

  /** Pages by `offset` until `pagination.total` is reached. A 403 propagates as `SnapTradeHttpError`. */
  async getTransactions(accountId: string, range: { startDate: string; endDate: string }): Promise<RawActivity[]> {
    const all: RawActivity[] = [];
    let offset = 0;
    for (let page = 0; page < MAX_PAGES; page++) {
      const body = await this.http.get<RawTransactionsResponse>(
        `/accounts/${encodeURIComponent(accountId)}/transactions`,
        {
          startDate: range.startDate,
          endDate: range.endDate,
          type: TRANSACTION_TYPES.join(","),
          limit: PAGE_LIMIT,
          offset,
        },
        accountId,
      );
      const data = body.data ?? [];
      all.push(...data);
      offset += data.length;
      const total = body.pagination?.total;
      if (data.length === 0) break;
      if (typeof total === "number" ? offset >= total : data.length < PAGE_LIMIT) break;
    }
    return all;
  }
}
