import type { TokenSet } from "@/lib/snaptrade/oauth";
import type { SessionData } from "./types";

/**
 * The session written after a successful grant. Signing in again from the
 * same browser keeps the session id, so the share link survives a reconnect
 * ("add your other brokerage, then rebuild"); the build starts over.
 */
export function sessionAfterGrant(
  existing: SessionData | null,
  tokens: TokenSet,
  now: number,
  newId: () => string,
): SessionData {
  return {
    v: 1,
    sid: existing?.sid ?? newId(),
    createdAt: now,
    tokens,
    build: { phase: "new" },
    realAccountTracked: existing?.realAccountTracked ?? false,
  };
}
