import { describe, expect, it } from "vitest";
import { parseQuizCookie } from "./quiz";

describe("quiz cookie", () => {
  it("keeps known moments and choices only", () => {
    const value = encodeURIComponent(JSON.stringify({ "spcx-listing": "bought", "nov5-selloff": "panic", "mar-low": "held", other: "held" }));
    expect(parseQuizCookie(value)).toEqual({ "spcx-listing": "bought" });
  });

  it("is null when missing, malformed or empty", () => {
    expect(parseQuizCookie(undefined)).toBeNull();
    expect(parseQuizCookie("{not json")).toBeNull();
    expect(parseQuizCookie(JSON.stringify({}))).toBeNull();
    expect(parseQuizCookie(JSON.stringify(["held"]))).toBeNull();
  });

  it("reads plain JSON too", () => {
    expect(parseQuizCookie(JSON.stringify({ "ant-listing": "not-watching" }))).toEqual({ "ant-listing": "not-watching" });
  });
});
