import type { TokenSet } from "@/lib/snaptrade/oauth";

/**
 * Where the recap build stands, kept in the session cookie so every
 * `GET /api/recap` can pick up where the last one stopped.
 * - `new`: nothing built yet (or a rebuild was asked for). `again` marks a
 *   rebuild after a finished build: it answers from one pull and never waits.
 * - `waiting`: a partial is stored; a syncing account has delivered nothing yet.
 * - `done`: the stored summary is final for now.
 */
export type BuildState =
  | { phase: "new"; again?: true }
  | { phase: "waiting"; startedAt: number; checkedAt: number }
  | { phase: "done"; builtAt: number };

/** Everything the encrypted session cookie holds. Never sent to the browser in readable form. */
export interface SessionData {
  v: 1;
  sid: string;
  /** Epoch ms. The session ends `SESSION_TTL_SECONDS` after this, however often it is used. */
  createdAt: number;
  tokens: TokenSet;
  build: BuildState;
  /** `real_account_present` has been recorded for this session. */
  realAccountTracked: boolean;
}

/** PKCE verifier and state between `/api/auth/start` and the callback. */
export interface OAuthPending {
  state: string;
  verifier: string;
  createdAt: number;
}
