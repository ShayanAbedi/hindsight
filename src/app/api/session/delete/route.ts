import { NextResponse, type NextRequest } from "next/server";
import { ROUTES } from "@/lib/contracts";
import { clearSession, readSessionData } from "@/lib/session";
import { readSnapTradeEnv, isMockSnapTrade } from "@/lib/snaptrade/env";
import { revokeToken } from "@/lib/snaptrade/oauth";
import { getRankStore, getStore } from "@/lib/store";

/**
 * POST. Delete-my-data: removes the Recap Summary, the Share Card and the
 * anonymous rank row, revokes the grant at SnapTrade, and clears the session
 * cookie.
 *
 * Answers JSON `{ ok: true }` to fetch calls. A plain HTML form post gets a
 * 303 to `/?deleted=1`. If a delete or the revocation fails, the cookie is
 * kept so the person can retry (every step is safe to repeat): JSON `{ ok: false, message }` (502)
 * or a 303 to `/privacy?delete=failed`.
 */
export async function POST(request: NextRequest) {
  const isForm = (request.headers.get("content-type") ?? "").includes("application/x-www-form-urlencoded")
    || (request.headers.get("content-type") ?? "").includes("multipart/form-data");
  const session = await readSessionData();

  if (session) {
    try {
      await Promise.all([getStore().deleteSession(session.sid), getRankStore().remove(session.sid)]);
      const env = readSnapTradeEnv();
      if (!isMockSnapTrade(env)) await revokeToken(env, session.tokens.refreshToken);
    } catch (err) {
      console.error("[session] delete failed", err);
      const message = "We couldn't finish deleting your data. Please try again.";
      if (isForm) return NextResponse.redirect(new URL(`${ROUTES.privacy}?delete=failed`, request.url), 303);
      return NextResponse.json({ ok: false, message }, { status: 502, headers: { "cache-control": "no-store" } });
    }
  }

  await clearSession();
  if (isForm) return NextResponse.redirect(new URL(`${ROUTES.home}?deleted=1`, request.url), 303);
  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
