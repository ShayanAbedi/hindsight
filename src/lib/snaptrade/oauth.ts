import type { SnapTradeEnv } from "./env";

/**
 * SnapTrade Personal OAuth: authorization code + PKCE S256, confidential
 * client using `client_secret_basic`, `scope=read`. Endpoints come from the
 * issuer's discovery document and are cached for the life of the process.
 */

export interface AuthServerMetadata {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  revocation_endpoint?: string;
  authorization_response_iss_parameter_supported?: boolean;
  code_challenge_methods_supported?: string[];
}

/** Tokens as the session keeps them. `expiresAt` is epoch ms from the response's `expires_in`. */
export interface TokenSet {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  scope: string | null;
}

export class OAuthError extends Error {
  constructor(
    message: string,
    /** The OAuth `error` code, e.g. `invalid_grant`, or `http_<status>` / `network`. */
    readonly code: string,
    readonly status: number | null = null,
  ) {
    super(message);
    this.name = "OAuthError";
  }

  /** The grant is gone (revoked, expired or already rotated): the person must authorize again. */
  get signedOut(): boolean {
    return this.code === "invalid_grant";
  }
}

const DISCOVERY_TTL_MS = 60 * 60 * 1000;
const discoveryCache = new Map<string, { at: number; meta: Promise<AuthServerMetadata> }>();

export function clearDiscoveryCache(): void {
  discoveryCache.clear();
}

export async function discover(
  issuer: string,
  fetchImpl: typeof fetch = fetch,
  now: number = Date.now(),
): Promise<AuthServerMetadata> {
  const cached = discoveryCache.get(issuer);
  if (cached && now - cached.at < DISCOVERY_TTL_MS) return cached.meta;

  const meta = (async () => {
    const res = await fetchImpl(`${issuer}/.well-known/oauth-authorization-server`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) throw new OAuthError(`discovery failed with ${res.status}`, `http_${res.status}`, res.status);
    const body = (await res.json()) as AuthServerMetadata;
    if (!body.authorization_endpoint || !body.token_endpoint) {
      throw new OAuthError("discovery document is missing endpoints", "bad_discovery");
    }
    if (body.issuer && body.issuer.replace(/\/$/, "") !== issuer) {
      throw new OAuthError("discovery issuer does not match", "bad_discovery");
    }
    return body;
  })();
  discoveryCache.set(issuer, { at: now, meta });
  meta.catch(() => discoveryCache.delete(issuer));
  return meta;
}

export function buildAuthorizeUrl(
  meta: AuthServerMetadata,
  env: SnapTradeEnv,
  params: { state: string; codeChallenge: string },
): string {
  const url = new URL(meta.authorization_endpoint);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", env.clientId);
  url.searchParams.set("redirect_uri", env.redirectUri);
  url.searchParams.set("scope", "read");
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

/** RFC 6749 2.3.1: client id and secret are form-urlencoded before Basic encoding. */
export function basicAuthHeader(clientId: string, clientSecret: string): string {
  const enc = (s: string) => encodeURIComponent(s).replace(/%20/g, "+");
  return `Basic ${btoa(`${enc(clientId)}:${enc(clientSecret)}`)}`;
}

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number | string;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
}

async function postForm(
  endpoint: string,
  env: SnapTradeEnv,
  form: Record<string, string>,
  fetchImpl: typeof fetch,
): Promise<{ res: Response; body: TokenResponse }> {
  let res: Response;
  try {
    res = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        authorization: basicAuthHeader(env.clientId, env.clientSecret),
        "content-type": "application/x-www-form-urlencoded",
        accept: "application/json",
      },
      body: new URLSearchParams(form).toString(),
      cache: "no-store",
    });
  } catch (err) {
    throw new OAuthError(`token endpoint unreachable: ${(err as Error).message}`, "network");
  }
  let body: TokenResponse = {};
  const text = await res.text();
  if (text) {
    try {
      body = JSON.parse(text) as TokenResponse;
    } catch {
      body = {};
    }
  }
  return { res, body };
}

function toTokenSet(body: TokenResponse, now: number, previousRefresh?: string): TokenSet {
  if (!body.access_token) throw new OAuthError("token response has no access_token", "bad_response");
  const refreshToken = body.refresh_token ?? previousRefresh;
  if (!refreshToken) throw new OAuthError("token response has no refresh_token", "bad_response");
  const expiresIn = Number(body.expires_in);
  // `expires_in` is RECOMMENDED, not required. Without it, treat the token as
  // short-lived so we refresh early rather than send an expired one.
  const lifetimeSec = Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 300;
  return {
    accessToken: body.access_token,
    refreshToken,
    expiresAt: now + lifetimeSec * 1000,
    scope: body.scope ?? null,
  };
}

function tokenError(res: Response, body: TokenResponse): OAuthError {
  const code = body.error ?? `http_${res.status}`;
  return new OAuthError(body.error_description ?? `token request failed (${code})`, code, res.status);
}

export async function exchangeCode(
  env: SnapTradeEnv,
  args: { code: string; codeVerifier: string },
  opts: { fetchImpl?: typeof fetch; now?: () => number } = {},
): Promise<TokenSet> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const meta = await discover(env.issuer, fetchImpl);
  const { res, body } = await postForm(
    meta.token_endpoint,
    env,
    {
      grant_type: "authorization_code",
      code: args.code,
      redirect_uri: env.redirectUri,
      code_verifier: args.codeVerifier,
    },
    fetchImpl,
  );
  if (!res.ok || body.error) throw tokenError(res, body);
  return toTokenSet(body, (opts.now ?? Date.now)());
}

/** One refresh. Rotation: the refresh token sent is spent and the response carries its replacement. */
export async function refreshTokens(
  env: SnapTradeEnv,
  refreshToken: string,
  opts: { fetchImpl?: typeof fetch; now?: () => number } = {},
): Promise<TokenSet> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const meta = await discover(env.issuer, fetchImpl);
  const { res, body } = await postForm(
    meta.token_endpoint,
    env,
    { grant_type: "refresh_token", refresh_token: refreshToken },
    fetchImpl,
  );
  if (!res.ok || body.error) throw tokenError(res, body);
  return toTokenSet(body, (opts.now ?? Date.now)(), refreshToken);
}

/**
 * Revokes the refresh token, which also invalidates its paired access token.
 * Throws on failure so the caller can surface a retry instead of reporting a
 * disconnect that did not happen.
 */
export async function revokeToken(
  env: SnapTradeEnv,
  refreshToken: string,
  opts: { fetchImpl?: typeof fetch } = {},
): Promise<void> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const meta = await discover(env.issuer, fetchImpl);
  const endpoint = meta.revocation_endpoint ?? `${env.issuer}/oauth/revoke_token/`;
  const { res, body } = await postForm(
    endpoint,
    env,
    { token: refreshToken, token_type_hint: "refresh_token" },
    fetchImpl,
  );
  // RFC 7009: an already-invalid token still answers 200, so any 200 is done.
  if (!res.ok) throw tokenError(res, body);
}
