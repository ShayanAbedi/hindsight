import { APP } from "@/lib/config";
import { ROUTES } from "@/lib/contracts";

/** SnapTrade settings read from the environment. Server only. */
export interface SnapTradeEnv {
  issuer: string;
  /** Base for data calls. The OpenAPI `servers` entry is the bare API host. */
  apiBase: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export function readSnapTradeEnv(): SnapTradeEnv {
  const issuer = (process.env.SNAPTRADE_ISSUER || "https://api.snaptrade.com").replace(/\/$/, "");
  return {
    issuer,
    apiBase: (process.env.SNAPTRADE_API_BASE || issuer).replace(/\/$/, ""),
    clientId: process.env.SNAPTRADE_CLIENT_ID ?? "",
    clientSecret: process.env.SNAPTRADE_CLIENT_SECRET ?? "",
    redirectUri: `${APP.url}${ROUTES.api.authCallback}`,
  };
}

/**
 * With no client credentials outside production, the data layer runs against
 * the in-process mock in `./mock.ts`: OAuth start signs in straight away and
 * the recap is built from synthetic accounts.
 */
export function isMockSnapTrade(env: SnapTradeEnv = readSnapTradeEnv()): boolean {
  if (process.env.SNAPTRADE_MOCK === "1") return true;
  if (process.env.SNAPTRADE_MOCK === "0") return false;
  return process.env.NODE_ENV !== "production" && (!env.clientId || !env.clientSecret);
}
