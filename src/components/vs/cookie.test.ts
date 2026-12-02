import { describe, expect, it } from "vitest";
import { clearVsCookie, readVsCookie, vsCookie } from "./cookie";

describe("the challenge cookie", () => {
  it("holds a public card id for seven days", () => {
    expect(vsCookie("abc123XYZ", false)).toBe("pr_vs=abc123XYZ; Path=/; Max-Age=604800; SameSite=Lax");
    expect(vsCookie("abc123XYZ", true)).toMatch(/; Secure$/);
  });

  it("reads the id back from document.cookie", () => {
    expect(readVsCookie("a=1; pr_vs=abc123XYZ; b=2")).toBe("abc123XYZ");
    expect(readVsCookie("pr_vs=abc123XYZ")).toBe("abc123XYZ");
    expect(readVsCookie("a=1")).toBeNull();
    expect(readVsCookie("")).toBeNull();
  });

  it("ignores a value that is not a card id", () => {
    expect(readVsCookie("pr_vs=%3Cscript%3E")).toBeNull();
    expect(readVsCookie("pr_vs=ab")).toBeNull();
    expect(readVsCookie("xpr_vs=abc123XYZ")).toBeNull();
  });

  it("clears by expiring", () => {
    expect(clearVsCookie()).toBe("pr_vs=; Path=/; Max-Age=0; SameSite=Lax");
  });
});
