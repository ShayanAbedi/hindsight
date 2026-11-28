import { describe, expect, it } from "vitest";
import { seal, unseal } from "./seal";

const secret = "x".repeat(40);

describe("sealed cookies", () => {
  it("round-trips a payload and hides its content", async () => {
    const value = await seal({ token: "secret-token" }, { expiresAt: Date.now() + 60_000, secret, purpose: "session" });
    expect(value).not.toContain("secret-token");
    expect(value.split(".")).toHaveLength(5);
    expect(await unseal(value, { secret, purpose: "session" })).toEqual({ token: "secret-token" });
  });

  it("rejects a tampered value, another key, another purpose and an expired value", async () => {
    const value = await seal({ a: 1 }, { expiresAt: Date.now() + 60_000, secret, purpose: "session" });
    const parts = value.split(".");
    parts[3] = parts[3].slice(0, -2) + (parts[3].endsWith("AA") ? "BB" : "AA");
    expect(await unseal(parts.join("."), { secret, purpose: "session" })).toBeNull();
    expect(await unseal(value, { secret: "y".repeat(40), purpose: "session" })).toBeNull();
    expect(await unseal(value, { secret, purpose: "oauth" })).toBeNull();
    expect(await unseal(value, { secret, purpose: "session", now: Date.now() + 120_000 })).toBeNull();
    expect(await unseal(undefined, { secret, purpose: "session" })).toBeNull();
  });
});
