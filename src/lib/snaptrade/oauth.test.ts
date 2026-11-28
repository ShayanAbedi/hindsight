import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearDiscoveryCache, discover, exchangeCode, OAuthError, refreshTokens, revokeToken } from "./oauth";

const env = {
  issuer: "https://api.snaptrade.com",
  apiBase: "https://api.snaptrade.com",
  clientId: "client id",
  clientSecret: "s3cret:+",
  redirectUri: "http://localhost:3000/api/auth/callback",
};
const discovery = {
  issuer: "https://api.snaptrade.com",
  authorization_endpoint: "https://dashboard.snaptrade.com/oauth/authorize",
  token_endpoint: "https://api.snaptrade.com/oauth/token/",
  revocation_endpoint: "https://api.snaptrade.com/oauth/revoke_token/",
};

function fakeServer(tokenResponses: { status: number; body: unknown }[]) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith("/.well-known/oauth-authorization-server")) return Response.json(discovery);
    const next = tokenResponses.shift() ?? { status: 200, body: {} };
    return Response.json(next.body, { status: next.status });
  });
  return { fetchImpl: fetchImpl as unknown as typeof fetch, calls };
}

const form = (init?: RequestInit) => Object.fromEntries(new URLSearchParams(String(init?.body)));

beforeEach(() => clearDiscoveryCache());

describe("discovery", () => {
  it("is fetched once and cached", async () => {
    const { fetchImpl, calls } = fakeServer([]);
    await discover(env.issuer, fetchImpl);
    await discover(env.issuer, fetchImpl);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.snaptrade.com/.well-known/oauth-authorization-server");
  });
});

describe("token exchange", () => {
  it("posts the code and verifier with client_secret_basic and uses expires_in", async () => {
    const { fetchImpl, calls } = fakeServer([
      { status: 200, body: { access_token: "at1", refresh_token: "rt1", expires_in: 1800, token_type: "Bearer", scope: "read" } },
    ]);
    const tokens = await exchangeCode(env, { code: "code-1", codeVerifier: "ver-1" }, { fetchImpl, now: () => 1_000 });
    expect(tokens).toEqual({ accessToken: "at1", refreshToken: "rt1", expiresAt: 1_000 + 1_800_000, scope: "read" });

    const token = calls[1];
    expect(token.url).toBe(discovery.token_endpoint);
    expect(token.init?.method).toBe("POST");
    const headers = new Headers(token.init?.headers);
    expect(headers.get("authorization")).toBe(`Basic ${btoa("client+id:s3cret%3A%2B")}`);
    expect(form(token.init)).toEqual({
      grant_type: "authorization_code",
      code: "code-1",
      redirect_uri: env.redirectUri,
      code_verifier: "ver-1",
    });
  });

  it("raises the OAuth error code", async () => {
    const { fetchImpl } = fakeServer([{ status: 400, body: { error: "invalid_grant" } }]);
    const err = await rejectionOf(exchangeCode(env, { code: "x", codeVerifier: "y" }, { fetchImpl }));
    expect(err).toBeInstanceOf(OAuthError);
    expect(err.code).toBe("invalid_grant");
    expect(err.signedOut).toBe(true);
  });
});

describe("refresh", () => {
  it("sends the refresh token and returns the rotated pair", async () => {
    const { fetchImpl, calls } = fakeServer([
      { status: 200, body: { access_token: "at2", refresh_token: "rt2", expires_in: 600 } },
    ]);
    const tokens = await refreshTokens(env, "rt1", { fetchImpl, now: () => 0 });
    expect(form(calls[1].init)).toEqual({ grant_type: "refresh_token", refresh_token: "rt1" });
    expect(tokens.refreshToken).toBe("rt2");
    expect(tokens.expiresAt).toBe(600_000);
  });

  it("treats invalid_grant as signed out and a 5xx as retryable", async () => {
    const a = fakeServer([{ status: 400, body: { error: "invalid_grant" } }]);
    const signedOut = await rejectionOf(refreshTokens(env, "rt1", { fetchImpl: a.fetchImpl }));
    expect(signedOut.signedOut).toBe(true);

    const b = fakeServer([{ status: 503, body: {} }]);
    const outage = await rejectionOf(refreshTokens(env, "rt1", { fetchImpl: b.fetchImpl }));
    expect(outage).toBeInstanceOf(OAuthError);
    expect(outage.signedOut).toBe(false);
  });
});

describe("revocation", () => {
  it("revokes the refresh token at the discovered endpoint", async () => {
    const { fetchImpl, calls } = fakeServer([{ status: 200, body: {} }]);
    await revokeToken(env, "rt9", { fetchImpl });
    expect(calls[1].url).toBe(discovery.revocation_endpoint);
    expect(form(calls[1].init)).toEqual({ token: "rt9", token_type_hint: "refresh_token" });
  });

  it("throws when revocation fails so the caller can offer a retry", async () => {
    const { fetchImpl } = fakeServer([{ status: 500, body: {} }]);
    await expect(revokeToken(env, "rt9", { fetchImpl })).rejects.toBeInstanceOf(OAuthError);
  });
});

type Rejected = { status?: number; body?: unknown; retryAfterMs?: number; code?: string; signedOut?: boolean };

function rejectionOf(p: Promise<unknown>): Promise<Rejected> {
  return p.then(
    () => {
      throw new Error("expected a rejection");
    },
    (e: unknown) => e as Rejected,
  );
}
