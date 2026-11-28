import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decideCallback } from "./callback";
import { buildAuthorizeUrl } from "./oauth";
import { codeChallengeS256, createPkce, createState, safeEqual } from "./pkce";

const env = {
  issuer: "https://api.snaptrade.com",
  apiBase: "https://api.snaptrade.com",
  clientId: "client-1",
  clientSecret: "secret",
  redirectUri: "http://localhost:3000/api/auth/callback",
};
const meta = {
  issuer: env.issuer,
  authorization_endpoint: "https://dashboard.snaptrade.com/oauth/authorize",
  token_endpoint: "https://api.snaptrade.com/oauth/token/",
};

describe("PKCE", () => {
  it("makes a 43-character base64url verifier and its S256 challenge", async () => {
    const { verifier, challenge, method } = await createPkce();
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(method).toBe("S256");
    expect(challenge).toBe(createHash("sha256").update(verifier).digest("base64url"));
  });

  it("computes S256 like the reference implementation", async () => {
    const verifier = "M25iVXpKU3puUjFaYWg3T1NDTDQtcW1ROUY5YXlwalNoc0hhakxifmZHag";
    expect(await codeChallengeS256(verifier)).toBe(createHash("sha256").update(verifier).digest("base64url"));
  });

  it("never repeats a verifier or state", async () => {
    const a = await createPkce();
    const b = await createPkce();
    expect(a.verifier).not.toBe(b.verifier);
    expect(createState()).not.toBe(createState());
  });

  it("puts every required parameter on the authorize URL", () => {
    const url = new URL(buildAuthorizeUrl(meta, env, { state: "st", codeChallenge: "ch" }));
    expect(url.origin + url.pathname).toBe(meta.authorization_endpoint);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      response_type: "code",
      client_id: "client-1",
      redirect_uri: env.redirectUri,
      scope: "read",
      state: "st",
      code_challenge: "ch",
      code_challenge_method: "S256",
    });
  });

  it("compares state in constant time", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});

describe("callback decision", () => {
  const pending = { state: "s-123", verifier: "v-456" };
  const q = (s: string) => new URLSearchParams(s);

  it("exchanges the code when state matches", () => {
    expect(decideCallback(q("code=c1&state=s-123"), pending, env.issuer)).toEqual({
      kind: "exchange",
      code: "c1",
      codeVerifier: "v-456",
    });
  });

  it("accepts a matching iss and rejects a foreign one", () => {
    expect(decideCallback(q(`code=c1&state=s-123&iss=${env.issuer}/`), pending, env.issuer).kind).toBe("exchange");
    expect(decideCallback(q("code=c1&state=s-123&iss=https://evil.example"), pending, env.issuer).kind).toBe("failed");
  });

  it("treats access_denied as cancelled and other errors as failed", () => {
    expect(decideCallback(q("error=access_denied&state=s-123"), pending, env.issuer).kind).toBe("cancelled");
    expect(decideCallback(q("error=access_denied"), null, env.issuer).kind).toBe("cancelled");
    expect(decideCallback(q("error=server_error&state=s-123"), pending, env.issuer).kind).toBe("failed");
  });

  it("fails on a state mismatch, a missing state, or no pending attempt", () => {
    expect(decideCallback(q("code=c1&state=other"), pending, env.issuer).kind).toBe("failed");
    expect(decideCallback(q("code=c1"), pending, env.issuer).kind).toBe("failed");
    expect(decideCallback(q("code=c1&state=s-123"), null, env.issuer).kind).toBe("failed");
    expect(decideCallback(q("state=s-123"), pending, env.issuer).kind).toBe("failed");
  });
});
