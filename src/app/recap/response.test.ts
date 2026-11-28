import { describe, expect, it } from "vitest";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import { parseRecapResponse, pollDelay } from "./response";

describe("parseRecapResponse", () => {
  it("passes through every RecapResponse state", () => {
    expect(parseRecapResponse({ state: "unauthenticated" }, 200)).toEqual({ state: "unauthenticated" });
    expect(parseRecapResponse({ state: "no-accounts", paperOnly: true }, 200)).toEqual({ state: "no-accounts", paperOnly: true });
    expect(parseRecapResponse({ state: "building", summary: null, retryAfterMs: 5000 }, 202)).toMatchObject({ state: "building" });
    expect(parseRecapResponse({ state: "ready", summary: SAMPLE_TRADER }, 200)).toMatchObject({ state: "ready" });
    expect(parseRecapResponse({ state: "error", message: "boom" }, 500)).toEqual({ state: "error", message: "boom" });
  });

  it("treats a bare 401 as signed out", () => {
    expect(parseRecapResponse(null, 401)).toEqual({ state: "unauthenticated" });
  });

  it("rejects bodies that do not match the contract", () => {
    expect(parseRecapResponse(null, 404)).toBeNull();
    expect(parseRecapResponse({ state: "ready" }, 200)).toBeNull();
    expect(parseRecapResponse({ state: "ready", summary: { slides: "x" } }, 200)).toBeNull();
    expect(parseRecapResponse({ state: "building", summary: null }, 200)).toMatchObject({ retryAfterMs: 5000 });
    expect(parseRecapResponse({ state: "mystery" }, 200)).toBeNull();
  });

  it("drops a malformed partial rather than failing the build state", () => {
    expect(parseRecapResponse({ state: "building", summary: { nope: true }, retryAfterMs: 3000 }, 200)).toEqual({
      state: "building",
      summary: null,
      retryAfterMs: 3000,
    });
    expect(parseRecapResponse({ state: "building", summary: SAMPLE_HOLDER, retryAfterMs: 3000 }, 200)).toMatchObject({
      summary: SAMPLE_HOLDER,
    });
  });
});

describe("pollDelay", () => {
  it("polls again only while building, never faster than a second", () => {
    expect(pollDelay({ state: "building", summary: null, retryAfterMs: 10000 })).toBe(10000);
    expect(pollDelay({ state: "building", summary: null, retryAfterMs: 0 })).toBe(1000);
    expect(pollDelay({ state: "ready", summary: SAMPLE_TRADER })).toBeNull();
    expect(pollDelay({ state: "no-accounts", paperOnly: false })).toBeNull();
  });
});
