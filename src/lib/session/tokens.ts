import { OAuthError, type TokenSet } from "@/lib/snaptrade/oauth";

/**
 * Access-token handling for one session. Refresh tokens rotate and SnapTrade
 * allows one refresh at a time per grant, so:
 * - refreshes are single-flight per session: concurrent callers share one call;
 * - the spent refresh token is remembered for a short while with its
 *   replacement, so a request that arrives carrying the old cookie (a second
 *   tab, a retried poll) gets the new pair instead of spending a dead token;
 * - every successful refresh marks the tokens changed so the caller writes
 *   the new pair back into the cookie.
 */

export type Refresher = (refreshToken: string) => Promise<TokenSet>;

/** Refresh this long before `expiresAt` so a token never expires mid-build. */
export const REFRESH_SKEW_MS = 60_000;
const ROTATION_MEMORY_MS = 5 * 60_000;

const inflight = new Map<string, Promise<TokenSet>>();
const rotated = new Map<string, { tokens: TokenSet; at: number }>();

export function resetTokenState(): void {
  inflight.clear();
  rotated.clear();
}

function prune(now: number) {
  for (const [key, entry] of rotated) if (now - entry.at > ROTATION_MEMORY_MS) rotated.delete(key);
}

export function refreshSingleFlight(
  sessionId: string,
  current: TokenSet,
  refresher: Refresher,
  now: () => number = Date.now,
): Promise<TokenSet> {
  prune(now());
  const known = rotated.get(current.refreshToken);
  if (known) return Promise.resolve(known.tokens);

  const running = inflight.get(sessionId);
  if (running) return running;

  const spent = current.refreshToken;
  const promise = refresher(spent)
    .then((tokens) => {
      rotated.set(spent, { tokens, at: now() });
      return tokens;
    })
    .finally(() => inflight.delete(sessionId));
  inflight.set(sessionId, promise);
  return promise;
}

/** Thrown when the grant is gone; the route clears the session and answers `unauthenticated`. */
export class SignedOutError extends Error {
  constructor(reason: string) {
    super(`signed out: ${reason}`);
    this.name = "SignedOutError";
  }
}

export class SessionTokens {
  private current: TokenSet;
  private dirty = false;

  constructor(
    private readonly sessionId: string,
    tokens: TokenSet,
    private readonly refresher: Refresher,
    private readonly now: () => number = Date.now,
  ) {
    this.current = tokens;
  }

  /** The latest pair; write it back to the cookie when `changed`. */
  get tokens(): TokenSet {
    return this.current;
  }

  get changed(): boolean {
    return this.dirty;
  }

  async accessToken(): Promise<string> {
    if (this.current.expiresAt - this.now() > REFRESH_SKEW_MS) return this.current.accessToken;
    return this.refresh();
  }

  /** After a 401: refresh once, whatever `expiresAt` says. */
  async forceRefresh(): Promise<string> {
    return this.refresh();
  }

  private async refresh(): Promise<string> {
    try {
      const next = await refreshSingleFlight(this.sessionId, this.current, this.refresher, this.now);
      if (next.refreshToken !== this.current.refreshToken || next.accessToken !== this.current.accessToken) {
        this.current = next;
        this.dirty = true;
      }
      return this.current.accessToken;
    } catch (err) {
      if (err instanceof OAuthError && err.signedOut) throw new SignedOutError(err.code);
      throw err;
    }
  }
}
