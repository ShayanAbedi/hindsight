import { describe, expect, it } from "vitest";
import { PAGE_LIMIT, SnapTradeClient, TRANSACTION_TYPES } from "./client";
import { AccountRateLimiter, SnapTradeHttp } from "./http";
import type { RawActivity } from "./types";

function activity(i: number): RawActivity {
  return {
    transaction_id: `t${i}`,
    type: "BUY",
    date: "2026-03-02T15:00:00Z",
    instrument: { kind: "stock", symbol: "AAPL" },
    priced_in: { kind: "cash", code: "USD" },
    amount: "-1",
    price: "1",
    units: "1",
    fee: "0",
  };
}

function clientWith(total: number, pageSizes?: number[]) {
  const urls: URL[] = [];
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = new URL(String(input));
    urls.push(url);
    const offset = Number(url.searchParams.get("offset"));
    const size = pageSizes ? (pageSizes[urls.length - 1] ?? 0) : Math.max(0, Math.min(PAGE_LIMIT, total - offset));
    return Response.json({
      data: Array.from({ length: size }, (_, i) => activity(offset + i)),
      pagination: { offset, limit: PAGE_LIMIT, total },
    });
  }) as typeof fetch;
  const tokens = { accessToken: async () => "at", forceRefresh: async () => "at" };
  const http = new SnapTradeHttp("https://api.snaptrade.com", tokens, new AccountRateLimiter(), {
    fetchImpl,
    sleep: async () => undefined,
  });
  return { client: new SnapTradeClient(http), urls };
}

describe("transactions paging", () => {
  it("pages by offset until pagination.total is reached", async () => {
    const { client, urls } = clientWith(2300);
    const txns = await client.getTransactions("acc-1", { startDate: "2026-01-01", endDate: "2026-11-27" });
    expect(txns).toHaveLength(2300);
    expect(urls.map((u) => u.searchParams.get("offset"))).toEqual(["0", "1000", "2000"]);
    const q = Object.fromEntries(urls[0].searchParams);
    expect(urls[0].pathname).toBe("/accounts/acc-1/transactions");
    expect(q).toEqual({
      startDate: "2026-01-01",
      endDate: "2026-11-27",
      type: TRANSACTION_TYPES.join(","),
      limit: "1000",
      offset: "0",
    });
    expect(q.type).not.toContain("TRANSFER");
  });

  it("advances by what came back when a page is short", async () => {
    const { client, urls } = clientWith(1500, [900, 600]);
    const txns = await client.getTransactions("acc-1", { startDate: "2026-01-01", endDate: "2026-11-27" });
    expect(txns).toHaveLength(1500);
    expect(urls.map((u) => u.searchParams.get("offset"))).toEqual(["0", "900"]);
  });

  it("stops on an empty page", async () => {
    const { client, urls } = clientWith(5000, [1000, 0]);
    await client.getTransactions("acc-1", { startDate: "2026-01-01", endDate: "2026-11-27" });
    expect(urls).toHaveLength(2);
  });

  it("makes one call for zero transactions", async () => {
    const { client, urls } = clientWith(0);
    expect(await client.getTransactions("acc-1", { startDate: "2026-01-01", endDate: "2026-11-27" })).toEqual([]);
    expect(urls).toHaveLength(1);
  });
});
