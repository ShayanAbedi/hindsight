import { describe, expect, it } from "vitest";
import { daysBetween, tradeDay, weekStart, weekdaysBetween, dayNumber } from "./dates";

describe("tradeDay", () => {
  it("uses a date-only value as is", () => {
    expect(tradeDay("2026-11-05")).toBe("2026-11-05");
    expect(tradeDay("2026-11-05T00:00:00Z")).toBe("2026-11-05");
    expect(tradeDay("2026-11-05T00:00:00.000Z")).toBe("2026-11-05");
  });

  it("converts a real time to the New York date, in winter and summer time", () => {
    expect(tradeDay("2026-11-06T01:30:00Z")).toBe("2026-11-05"); // 8:30 pm EST
    expect(tradeDay("2026-11-06T05:00:00Z")).toBe("2026-11-06"); // midnight EST
    expect(tradeDay("2026-06-12T03:00:00Z")).toBe("2026-06-11"); // 11 pm EDT
    expect(tradeDay("2026-06-12T04:00:00Z")).toBe("2026-06-12"); // midnight EDT
    expect(tradeDay("2026-01-01T03:00:00Z")).toBe("2025-12-31");
  });

  it("accepts offsets and rejects garbage", () => {
    expect(tradeDay("2026-03-05T21:00:00-05:00")).toBe("2026-03-05");
    expect(tradeDay("not a date")).toBeNull();
  });
});

describe("calendar helpers", () => {
  it("counts days and weekdays", () => {
    expect(daysBetween("2026-06-12", "2026-06-15")).toBe(3);
    expect(weekdaysBetween("2026-11-05", "2026-11-20")).toBe(12);
    expect(weekdaysBetween("2026-11-21", "2026-11-22")).toBe(0);
  });

  it("finds the Monday of a week", () => {
    expect(weekStart("2026-11-13")).toBe(dayNumber("2026-11-09"));
    expect(weekStart("2026-11-09")).toBe(dayNumber("2026-11-09"));
    expect(weekStart("2026-11-15")).toBe(dayNumber("2026-11-09"));
  });
});
