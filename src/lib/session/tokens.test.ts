import { beforeEach, describe, expect, it, vi } from "vitest";
import { OAuthError, type TokenSet } from "@/lib/snaptrade/oauth";
import { REFRESH_SKEW_MS, resetTokenState, SessionTokens, SignedOutError } from "./tokens";

const expired = (n: number, now = 0): TokenSet => ({
  accessToken: `at${n}`,
  refreshToken: `rt${n}`,
  expiresAt: now + 1_000,
  scope: "read",
});
const fresh = (n: number, now = 0): TokenSet => ({ ...expired(n, now), expiresAt: now + 3_600_000 });

beforeEach(() => resetTokenState());

describe("session tokens", () => {
  it("uses the access token while it is outside the refresh window", async () => {
    const refresher = vi.fn();
    const t = new SessionTokens("s1", { ...fresh(1), expiresAt: REFRESH_SKEW_MS + 5_000 }, refresher, () => 0);
    expect(await t.accessToken()).toBe("at1");
    expect(refresher).not.toHaveBeenCalled();
    expect(t.changed).toBe(false);
  });

  it("refreshes inside the window and keeps the rotated refresh token", async () => {
    const refresher = vi.fn(async (rt: string) => {
      expect(rt).toBe("rt1");
      return fresh(2);
    });
    const t = new SessionTokens("s1", expired(1), refresher, () => 0);
    expect(await t.accessToken()).toBe("at2");
    expect(t.changed).toBe(true);
    expect(t.tokens.refreshToken).toBe("rt2");
  });

  it("runs one refresh at a time per session; concurrent callers share it", async () => {
    let release!: (t: TokenSet) => void;
    const refresher = vi.fn(() => new Promise<TokenSet>((r) => (release = r)));
    const a = new SessionTokens("s1", expired(1), refresher, () => 0);
    const b = new SessionTokens("s1", expired(1), refresher, () => 0);
    const pending = Promise.all([a.accessToken(), b.accessToken(), a.accessToken()]);
    release(fresh(2));
    expect(await pending).toEqual(["at2", "at2", "at2"]);
    expect(refresher).toHaveBeenCalledTimes(1);
    expect(b.tokens.refreshToken).toBe("rt2");
  });

  it("hands the new pair to a later request still carrying the spent refresh token", async () => {
    const refresher = vi.fn(async () => fresh(2));
    await new SessionTokens("s1", expired(1), refresher, () => 0).accessToken();
    const late = new SessionTokens("s1", expired(1), refresher, () => 1_000);
    expect(await late.accessToken()).toBe("at2");
    expect(refresher).toHaveBeenCalledTimes(1);
    expect(late.tokens.refreshToken).toBe("rt2");
  });

  it("chains rotations: each refresh spends the newest refresh token", async () => {
    let n = 1;
    const refresher = vi.fn(async (rt: string) => {
      expect(rt).toBe(`rt${n}`);
      n++;
      return expired(n);
    });
    const t = new SessionTokens("s1", expired(1), refresher, () => 0);
    await t.accessToken();
    await t.forceRefresh();
    expect(refresher.mock.calls.map((c) => c[0])).toEqual(["rt1", "rt2"]);
    expect(t.tokens.refreshToken).toBe("rt3");
  });

  it("does not share refreshes between sessions", async () => {
    const refresher = vi.fn(async (rt: string) => (rt === "rt1" ? fresh(2) : fresh(20)));
    const [a, b] = await Promise.all([
      new SessionTokens("s1", expired(1), refresher, () => 0).accessToken(),
      new SessionTokens("s2", expired(10), refresher, () => 0).accessToken(),
    ]);
    expect([a, b]).toEqual(["at2", "at20"]);
    expect(refresher).toHaveBeenCalledTimes(2);
  });

  it("treats invalid_grant as signed out", async () => {
    const t = new SessionTokens("s1", expired(1), async () => {
      throw new OAuthError("gone", "invalid_grant", 400);
    }, () => 0);
    await expect(t.accessToken()).rejects.toBeInstanceOf(SignedOutError);
  });

  it("keeps the saved tokens on a network failure", async () => {
    const t = new SessionTokens("s1", expired(1), async () => {
      throw new OAuthError("down", "network");
    }, () => 0);
    await expect(t.accessToken()).rejects.toBeInstanceOf(OAuthError);
    expect(t.tokens.refreshToken).toBe("rt1");
    expect(t.changed).toBe(false);
  });
});
