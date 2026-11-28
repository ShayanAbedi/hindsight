import { NextResponse, type NextRequest } from "next/server";
import { trackServer } from "@/lib/analytics/server";
import { ROUTES } from "@/lib/contracts";
import { newSessionId, readSessionData, takeOAuthPending, writeSessionData } from "@/lib/session";
import { sessionAfterGrant } from "@/lib/session/signIn";
import { decideCallback } from "@/lib/snaptrade/callback";
import { readSnapTradeEnv } from "@/lib/snaptrade/env";
import { exchangeCode, revokeToken } from "@/lib/snaptrade/oauth";

/**
 * GET. The OAuth redirect URI. Success lands on /recap. A denied or
 * cancelled grant lands on /?connect=cancelled; anything else that goes
 * wrong (state mismatch, expired attempt, failed exchange) on /?connect=failed.
 */
export async function GET(request: NextRequest) {
  const env = readSnapTradeEnv();
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url), 302);
  const decision = decideCallback(request.nextUrl.searchParams, await takeOAuthPending(), env.issuer);

  if (decision.kind === "cancelled") {
    await trackServer("oauth_cancelled", { reason: decision.reason });
    return to(`${ROUTES.home}?connect=cancelled`);
  }
  if (decision.kind === "failed") {
    console.error("[auth] callback rejected:", decision.reason);
    return to(`${ROUTES.home}?connect=failed`);
  }

  try {
    const now = Date.now();
    const tokens = await exchangeCode(env, { code: decision.code, codeVerifier: decision.codeVerifier });
    const existing = await readSessionData();
    if (existing && existing.tokens.refreshToken !== tokens.refreshToken) {
      // This browser's previous grant is replaced; don't leave its tokens live.
      revokeToken(env, existing.tokens.refreshToken).catch(() => undefined);
    }
    await writeSessionData(sessionAfterGrant(existing, tokens, now, newSessionId), now);
    await trackServer("oauth_success");
    return to(ROUTES.recap);
  } catch (err) {
    console.error("[auth] code exchange failed", err);
    return to(`${ROUTES.home}?connect=failed`);
  }
}
