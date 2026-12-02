import { describe, expect, it } from "vitest";
import { getDemoSummary } from "@/lib/demo";
import { compareCards } from "@/lib/share/versus";
import { calendarMonths } from "./landingCalendar";

describe("the landing page's year calendar", () => {
  const months = calendarMonths(2026, ["2026-01-05", "2026-02-28", "2026-11-05"], ["2026-11-05", "2026-06-05"]);

  it("has twelve months of thirty-one places, blank past each month's end", () => {
    expect(months).toHaveLength(12);
    expect(months.every((m) => m.length === 31)).toBe(true);
    expect(months[1].slice(28)).toEqual(["none", "none", "none"]);
    expect(months[3][30]).toBe("none");
    expect(months[0][30]).toBe("quiet");
  });

  it("marks a day with a trade, and a worst day whether or not it had one", () => {
    expect(months[0][4]).toBe("trade");
    expect(months[1][27]).toBe("trade");
    expect(months[0][5]).toBe("quiet");
    expect(months[10][4]).toBe("worst");
    expect(months[5][4]).toBe("worst");
  });
});

describe("the landing page's sample data", () => {
  it("has a year of trades and five worst days to draw", () => {
    const trader = getDemoSummary("trader");
    expect(trader.yearPicture?.days.length).toBeGreaterThan(20);
    expect(trader.worstDays?.days).toHaveLength(5);
  });

  it("has two full cards to set head to head", () => {
    const vs = compareCards({ card: getDemoSummary("trader").card ?? undefined }, { card: getDemoSummary("holder").card ?? undefined });
    expect(vs?.lines).toHaveLength(6);
  });
});
