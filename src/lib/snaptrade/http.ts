/**
 * HTTP for SnapTrade data calls: bearer auth with one refresh-and-retry on
 * 401, a per-account limiter (10 requests per minute, shared across
 * endpoints), and retries that honour `Retry-After` on 429 and 503.
 */

export interface TokenProvider {
  accessToken(): Promise<string>;
  forceRefresh(): Promise<string>;
}

export interface HttpDeps {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  random?: () => number;
}

export class SnapTradeHttpError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
    readonly body: unknown,
  ) {
    super(`SnapTrade ${status} on ${path}`);
    this.name = "SnapTradeHttpError";
  }
}

/** The server asked us to wait longer than one poll should block; try again on a later poll. */
export class RateLimitedError extends Error {
  constructor(readonly retryAfterMs: number) {
    super(`rate limited, retry in ${retryAfterMs}ms`);
    this.name = "RateLimitedError";
  }
}

export const ACCOUNT_LIMIT = 10;
export const ACCOUNT_WINDOW_MS = 60_000;
/** The longest single wait one request will sit through before giving up to a later poll. */
export const MAX_INLINE_WAIT_MS = 20_000;
const MAX_ATTEMPTS = 4;

export const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Sliding-window limiter per account. Process-local: it keeps one server
 * instance inside the limit, and `Retry-After` covers the rest.
 */
export class AccountRateLimiter {
  private readonly calls = new Map<string, number[]>();

  constructor(
    private readonly limit = ACCOUNT_LIMIT,
    private readonly windowMs = ACCOUNT_WINDOW_MS,
  ) {}

  /** Milliseconds to wait before the next call for this account may go. */
  delayFor(accountId: string, now: number): number {
    const recent = (this.calls.get(accountId) ?? []).filter((t) => now - t < this.windowMs);
    this.calls.set(accountId, recent);
    if (recent.length < this.limit) return 0;
    return recent[0] + this.windowMs - now;
  }

  record(accountId: string, now: number): void {
    const list = this.calls.get(accountId) ?? [];
    list.push(now);
    this.calls.set(accountId, list);
  }

  /** Holds a slot for this account, after waiting if the window is full. */
  async acquire(accountId: string, sleep: (ms: number) => Promise<void>, now: () => number) {
    for (;;) {
      const wait = this.delayFor(accountId, now());
      if (wait <= 0) break;
      if (wait > MAX_INLINE_WAIT_MS) throw new RateLimitedError(wait);
      await sleep(wait);
    }
    this.record(accountId, now());
  }
}

const globalLimiter = globalThis as unknown as { __snaptradeLimiter?: AccountRateLimiter };
export function sharedLimiter(): AccountRateLimiter {
  return (globalLimiter.__snaptradeLimiter ??= new AccountRateLimiter());
}

/** `Retry-After` is either delta-seconds or an HTTP date. */
export function parseRetryAfter(value: string | null, now: number): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}

export class SnapTradeHttp {
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(
    private readonly baseUrl: string,
    private readonly tokens: TokenProvider,
    private readonly limiter: AccountRateLimiter = sharedLimiter(),
    deps: HttpDeps = {},
  ) {
    this.fetchImpl = deps.fetchImpl ?? fetch;
    this.sleep = deps.sleep ?? defaultSleep;
    this.now = deps.now ?? Date.now;
    this.random = deps.random ?? Math.random;
  }

  /**
   * GET a JSON body. `accountId` puts the call under that account's limit.
   * Errors other than 401/429/503 are thrown as `SnapTradeHttpError` straight away.
   */
  async get<T>(path: string, query: Record<string, string | number> = {}, accountId?: string): Promise<T> {
    const url = new URL(this.baseUrl + path);
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));

    let refreshed = false;
    for (let attempt = 1; ; attempt++) {
      if (accountId) await this.limiter.acquire(accountId, this.sleep, this.now);
      const token = await this.tokens.accessToken();
      const res = await this.fetchImpl(url, {
        headers: { authorization: `Bearer ${token}`, accept: "application/json" },
        cache: "no-store",
      });

      if (res.ok) return (await res.json()) as T;

      if (res.status === 401 && !refreshed) {
        refreshed = true;
        await res.body?.cancel();
        await this.tokens.forceRefresh();
        attempt--;
        continue;
      }

      if ((res.status === 429 || res.status === 503) && attempt < MAX_ATTEMPTS) {
        const hinted = parseRetryAfter(res.headers.get("retry-after"), this.now());
        await res.body?.cancel();
        const backoff = 1000 * 2 ** (attempt - 1) * (0.5 + this.random());
        const wait = hinted ?? backoff;
        if (wait > MAX_INLINE_WAIT_MS) throw new RateLimitedError(wait);
        await this.sleep(wait);
        continue;
      }

      if (res.status === 429) {
        const hinted = parseRetryAfter(res.headers.get("retry-after"), this.now());
        throw new RateLimitedError(hinted ?? ACCOUNT_WINDOW_MS);
      }

      let body: unknown = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      throw new SnapTradeHttpError(res.status, path, body);
    }
  }
}
