import { describe, expect, it } from "vitest";
import { normalizeRef, readCookie, refCookie } from "./ref";

describe("normalizeRef", () => {
  it("keeps simple channel labels", () => {
    expect(normalizeRef("tiktok")).toBe("tiktok");
    expect(normalizeRef(" IG_Story-2 ")).toBe("ig_story-2");
  });

  it("drops characters that could carry data or break a cookie", () => {
    expect(normalizeRef("a@b.com")).toBe("abcom");
    expect(normalizeRef("x;y=z")).toBe("xyz");
  });

  it("returns null for empty or junk values", () => {
    expect(normalizeRef(null)).toBeNull();
    expect(normalizeRef("")).toBeNull();
    expect(normalizeRef("!!!")).toBeNull();
  });

  it("caps the length", () => {
    expect(normalizeRef("a".repeat(100))).toHaveLength(32);
  });
});

describe("readCookie", () => {
  it("finds a cookie among others and decodes it", () => {
    expect(readCookie("a=1; pr_ref=tiktok; b=2", "pr_ref")).toBe("tiktok");
    expect(readCookie("pr_quiz=%7B%7D", "pr_quiz")).toBe("{}");
    expect(readCookie("a=1", "pr_ref")).toBeNull();
  });

  it("round-trips with refCookie", () => {
    const set = refCookie("share", true);
    expect(set).toContain("pr_ref=share");
    expect(set).toContain("Secure");
    expect(set).not.toContain("Max-Age");
  });
});
