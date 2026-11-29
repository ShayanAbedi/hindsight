import { describe, expect, it } from "vitest";
import { SPX, pctChange } from "./evidence";
import { MARKET_HOLIDAYS_2026, WORST_DAYS, WORST_DAYS_AS_OF, worstDayMove } from "./worstDays";

describe("worst days table", () => {
  it("keeps more than five, worst first, every move a fall", () => {
    expect(WORST_DAYS.length).toBeGreaterThan(5);
    const moves = WORST_DAYS.map(worstDayMove);
    for (let i = 1; i < moves.length; i++) expect(moves[i]).toBeGreaterThanOrEqual(moves[i - 1]);
    for (const m of moves) expect(m).toBeLessThan(0);
    expect(new Set(WORST_DAYS.map((d) => d.date)).size).toBe(WORST_DAYS.length);
    for (const d of WORST_DAYS) expect(d.date <= WORST_DAYS_AS_OF).toBe(true);
  });

  it("the five worst round to the figures the slide prints", () => {
    expect(WORST_DAYS.slice(0, 5).map((d) => Math.round(worstDayMove(d) * 10) / 10)).toEqual([-4.4, -3.7, -2.6, -2.1, -2]);
  });

  it("agrees with the closes the moments were verified against", () => {
    const nov5 = WORST_DAYS.find((d) => d.date === "2026-11-05")!;
    expect(nov5.prevClose).toBe(SPX["2026-11-04"].close);
    expect(nov5.close).toBe(SPX["2026-11-05"].close);
    expect(worstDayMove(nov5)).toBeCloseTo(pctChange(SPX["2026-11-04"].close, SPX["2026-11-05"].close), 10);
    const nov20 = WORST_DAYS.find((d) => d.date === "2026-11-20")!;
    expect(nov20.close).toBe(SPX["2026-11-20"].close);
  });

  it("chains: where one row's previous session is another row, the closes match", () => {
    const byDate = new Map(WORST_DAYS.map((d) => [d.date, d]));
    for (const d of WORST_DAYS) {
      const prev = byDate.get(d.prevDate);
      if (prev) expect(d.prevClose).toBe(prev.close);
    }
  });

  it("no worst day falls on a weekend or a market holiday", () => {
    for (const d of WORST_DAYS) {
      const wd = new Date(`${d.date}T00:00:00Z`).getUTCDay();
      expect(wd === 0 || wd === 6).toBe(false);
      expect(MARKET_HOLIDAYS_2026.has(d.date)).toBe(false);
    }
  });
});
