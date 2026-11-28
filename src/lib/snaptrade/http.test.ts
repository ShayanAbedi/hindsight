import { describe, expect, it, vi } from "vitest";
import { AccountRateLimiter, parseRetryAfter, RateLimitedError, SnapTradeHttp, SnapTradeHttpError } from "./http";

function harness(responses: (() => Response)[]) {
  let clock = 0;
  const sleeps: number[] = [];
  const seen: { url: string; auth: string | null }[] = [];
  const fetchImpl = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    seen.push({ url: String(input), auth: new Headers(init?.headers).get("authorization") });
    const next = responses.shift();
    if (!next) throw new Error("unexpected request");
    return next();
  }) as unknown as typeof fetch;
  let token = "at1";
  const tokens = {
    accessToken: vi.fn(async () => token),
    forceRefresh: vi.fn(async () => (token = "at2")),
  };
  const http = new SnapTradeHttp("https://api.snaptrade.com", tokens, new AccountRateLimiter(), {
    fetchImpl,
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
    random: () => 0.5,
  });
  return { http, sleeps, seen, tokens, advance: (ms: number) => (clock += ms) };
}

const ok = (body: unknown) => () => Response.json(body);
const status = (code: number, headers: Record<string, string> = {}, body: unknown = {}) => () =>
  Response.json(body, { status: code, headers });

describe("SnapTrade HTTP", () => {
  it("sends the bearer token and query", async () => {
    const h = harness([ok({ results: [] })]);
    await h.http.get("/accounts/all", { a: 1 });
    expect(h.seen[0]).toEqual({ url: "https://api.snaptrade.com/accounts/all?a=1", auth: "Bearer at1" });
  });

  it("waits for Retry-After on 429 and retries", async () => {
    const h = harness([status(429, { "retry-after": "7" }), ok({ ok: true })]);
    expect(await h.http.get("/x", {}, "acc")).toEqual({ ok: true });
    expect(h.sleeps).toEqual([7000]);
  });

  it("retries a 503 (sync lock held) with backoff when there is no Retry-After", async () => {
    const h = harness([status(503), status(503), ok({ ok: true })]);
    await h.http.get("/x", {}, "acc");
    expect(h.sleeps).toEqual([1000, 2000]);
  });

  it("gives a long Retry-After back to the caller instead of blocking", async () => {
    const h = harness([status(429, { "retry-after": "45" })]);
    const err = await rejectionOf(h.http.get("/x", {}, "acc"));
    expect(err).toBeInstanceOf(RateLimitedError);
    expect(err.retryAfterMs).toBe(45_000);
  });

  it("refreshes once on 401 and retries with the new token", async () => {
    const h = harness([status(401), ok({ ok: true })]);
    await h.http.get("/x");
    expect(h.tokens.forceRefresh).toHaveBeenCalledTimes(1);
    expect(h.seen.map((s) => s.auth)).toEqual(["Bearer at1", "Bearer at2"]);
  });

  it("does not refresh twice: a second 401 is an error", async () => {
    const h = harness([status(401), status(401)]);
    const err = await rejectionOf(h.http.get("/x"));
    expect(err).toBeInstanceOf(SnapTradeHttpError);
    expect(err.status).toBe(401);
  });

  it("surfaces a 403 with its body", async () => {
    const h = harness([status(403, {}, { default_code: 1066 })]);
    const err = await rejectionOf(h.http.get("/x", {}, "acc"));
    expect(err).toBeInstanceOf(SnapTradeHttpError);
    expect(err.status).toBe(403);
    expect(err.body).toEqual({ default_code: 1066 });
  });

  it("keeps each account to 10 requests a minute", async () => {
    const h = harness(Array.from({ length: 12 }, () => ok({})));
    for (let i = 0; i < 10; i++) await h.http.get("/x", {}, "acc");
    expect(h.sleeps).toEqual([]);
    await h.http.get("/y", {}, "other");
    expect(h.sleeps).toEqual([]);
    h.advance(45_000);
    await h.http.get("/x", {}, "acc");
    expect(h.sleeps).toEqual([15_000]);
  });
});

describe("rate limiter", () => {
  it("hands a wait longer than one poll back to the caller", async () => {
    const limiter = new AccountRateLimiter(1, 60_000);
    limiter.record("a", 0);
    await expect(limiter.acquire("a", async () => undefined, () => 1_000)).rejects.toBeInstanceOf(RateLimitedError);
  });
});

describe("Retry-After", () => {
  it("reads seconds and HTTP dates", () => {
    expect(parseRetryAfter("3", 0)).toBe(3000);
    expect(parseRetryAfter(new Date(10_000).toUTCString(), 4_000)).toBe(6_000);
    expect(parseRetryAfter(null, 0)).toBeNull();
    expect(parseRetryAfter("soon", 0)).toBeNull();
  });
});

type Rejected = { status?: number; body?: unknown; retryAfterMs?: number; code?: string; signedOut?: boolean };

function rejectionOf(p: Promise<unknown>): Promise<Rejected> {
  return p.then(
    () => {
      throw new Error("expected a rejection");
    },
    (e: unknown) => e as Rejected,
  );
}
