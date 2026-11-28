import { cookies } from "next/headers";
import { APP } from "@/lib/config";
import { COOKIES, SESSION_TTL_SECONDS, type Session } from "@/lib/contracts";
import { seal, unseal } from "./seal";
import type { OAuthPending, SessionData } from "./types";

export type { BuildState, OAuthPending, SessionData } from "./types";
export { SessionTokens, SignedOutError } from "./tokens";

/**
 * SEAM (owned by the data area). Returns the signed-in session, or null.
 * Only the session id leaves this module; tokens stay in the encrypted cookie.
 */
export async function getSession(): Promise<Session | null> {
  const data = await readSessionData();
  return data ? { id: data.sid } : null;
}

const SESSION_PURPOSE = "session";
const OAUTH_PURPOSE = "oauth";
/** Short-lived cookie holding the PKCE verifier and state between start and callback. Data area only. */
export const OAUTH_COOKIE = "pr_oauth";
const OAUTH_TTL_SECONDS = 10 * 60;

function baseCookieOptions() {
  return {
    httpOnly: true,
    secure: APP.url.startsWith("https://"),
    // Lax: the OAuth callback is a top-level GET navigation back from SnapTrade.
    sameSite: "lax" as const,
    path: "/",
  };
}

export function sessionExpiresAt(data: Pick<SessionData, "createdAt">): number {
  return data.createdAt + SESSION_TTL_SECONDS * 1000;
}

export async function sealSession(data: SessionData, secret?: string): Promise<string> {
  return seal(data as unknown as Record<string, unknown>, {
    expiresAt: sessionExpiresAt(data),
    secret,
    purpose: SESSION_PURPOSE,
  });
}

export async function unsealSession(
  value: string | undefined,
  opts: { secret?: string; now?: number } = {},
): Promise<SessionData | null> {
  const data = await unseal<SessionData>(value, { ...opts, purpose: SESSION_PURPOSE });
  if (!data || data.v !== 1 || !data.sid || !data.tokens) return null;
  return data;
}

export async function readSessionData(): Promise<SessionData | null> {
  const jar = await cookies();
  return unsealSession(jar.get(COOKIES.session)?.value);
}

/** Route Handlers only: cookies cannot be set while rendering. */
export async function writeSessionData(data: SessionData, now: number = Date.now()): Promise<void> {
  const maxAge = Math.max(0, Math.floor((sessionExpiresAt(data) - now) / 1000));
  const jar = await cookies();
  jar.set(COOKIES.session, await sealSession(data), { ...baseCookieOptions(), maxAge });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIES.session, "", { ...baseCookieOptions(), maxAge: 0 });
}

export async function writeOAuthPending(pending: OAuthPending): Promise<void> {
  const value = await seal(pending as unknown as Record<string, unknown>, {
    expiresAt: pending.createdAt + OAUTH_TTL_SECONDS * 1000,
    purpose: OAUTH_PURPOSE,
  });
  const jar = await cookies();
  jar.set(OAUTH_COOKIE, value, { ...baseCookieOptions(), maxAge: OAUTH_TTL_SECONDS });
}

/** Reads and clears the pending OAuth attempt, so a state value works once. */
export async function takeOAuthPending(): Promise<OAuthPending | null> {
  const jar = await cookies();
  const value = jar.get(OAUTH_COOKIE)?.value;
  jar.set(OAUTH_COOKIE, "", { ...baseCookieOptions(), maxAge: 0 });
  return unseal<OAuthPending>(value, { purpose: OAUTH_PURPOSE });
}

export function newSessionId(): string {
  return crypto.randomUUID();
}
