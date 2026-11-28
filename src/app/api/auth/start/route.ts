import { connection, NextResponse, type NextRequest } from "next/server";
import { APP } from "@/lib/config";
import { ROUTES } from "@/lib/contracts";
import { newSessionId, readSessionData, writeOAuthPending, writeSessionData } from "@/lib/session";
import { sessionAfterGrant } from "@/lib/session/signIn";
import { readSnapTradeEnv, isMockSnapTrade } from "@/lib/snaptrade/env";
import { mockTokens } from "@/lib/snaptrade/mock";
import { buildAuthorizeUrl, discover } from "@/lib/snaptrade/oauth";
import { createPkce, createState } from "@/lib/snaptrade/pkce";

/** GET. Starts OAuth (PKCE S256 + state) and redirects to SnapTrade's consent screen. */
export async function GET(request: NextRequest) {
  // Per-request only: never prerendered at build time.
  await connection();
  const env = readSnapTradeEnv();
  const now = Date.now();

  // The PKCE cookie must be set on the host the callback returns to.
  const canonical = new URL(APP.url);
  if (process.env.NODE_ENV === "production" && request.nextUrl.host !== canonical.host) {
    return NextResponse.redirect(new URL(ROUTES.api.authStart, canonical), 302);
  }

  if (isMockSnapTrade(env)) {
    // Local development without credentials: sign in to the mock straight away.
    await writeSessionData(sessionAfterGrant(await readSessionData(), mockTokens(now), now, newSessionId), now);
    return NextResponse.redirect(new URL(ROUTES.recap, request.url), 302);
  }

  if (!env.clientId || !env.clientSecret) {
    console.error("[auth] SNAPTRADE_CLIENT_ID / SNAPTRADE_CLIENT_SECRET are not set");
    return NextResponse.redirect(new URL(`${ROUTES.home}?connect=failed`, request.url), 302);
  }

  try {
    const meta = await discover(env.issuer);
    const pkce = await createPkce();
    const state = createState();
    await writeOAuthPending({ state, verifier: pkce.verifier, createdAt: now });
    return NextResponse.redirect(buildAuthorizeUrl(meta, env, { state, codeChallenge: pkce.challenge }), 302);
  } catch (err) {
    console.error("[auth] could not start OAuth", err);
    return NextResponse.redirect(new URL(`${ROUTES.home}?connect=failed`, request.url), 302);
  }
}
