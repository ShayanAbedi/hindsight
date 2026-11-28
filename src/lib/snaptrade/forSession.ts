import { SessionTokens } from "@/lib/session/tokens";
import type { SessionData } from "@/lib/session/types";
import { SnapTradeClient, type SnapTradeApi } from "./client";
import { readSnapTradeEnv, isMockSnapTrade } from "./env";
import { SnapTradeHttp } from "./http";
import { MockSnapTrade, mockTokens } from "./mock";
import { refreshTokens } from "./oauth";

/** The SnapTrade API for one session, with its token source. The mock is used when no credentials are set. */
export function snapTradeForSession(data: SessionData): { api: SnapTradeApi; tokens: SessionTokens } {
  const env = readSnapTradeEnv();
  if (isMockSnapTrade(env)) {
    const tokens = new SessionTokens(data.sid, data.tokens, async () => mockTokens(Date.now()));
    return { api: new MockSnapTrade(data.createdAt), tokens };
  }
  const tokens = new SessionTokens(data.sid, data.tokens, (rt) => refreshTokens(env, rt));
  return { api: new SnapTradeClient(new SnapTradeHttp(env.apiBase, tokens)), tokens };
}
