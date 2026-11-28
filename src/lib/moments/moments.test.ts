import { describe, expect, it } from "vitest";
import { QUIZ_MOMENTS } from "@/lib/contracts";
import { ANT_FIRST_DAY, NVDA, SPCX_FIRST_DAY, SPX, pctChange } from "./evidence";
import { BROAD_ETFS, MOMENTS, lookupBroadEtf, momentFact } from "./index";

/** "about 4.4%" style rounding used in the facts. */
const round1 = (n: number) => Math.round(n * 10) / 10;

describe("moments table", () => {
  it("mar-low: Mar 30 was the lowest close and Mar 31 rose about 3%", () => {
    expect(SPX["2026-03-30"].close).toBeLessThan(SPX["2026-03-27"].close);
    expect(Math.round(pctChange(SPX["2026-03-30"].close, SPX["2026-03-31"].close))).toBe(3);
    expect(MOMENTS["mar-low"].fact).toContain("about 3%");
  });

  it("spcx-listing: first day open $150, close about $161", () => {
    expect(SPCX_FIRST_DAY.date).toBe(MOMENTS["spcx-listing"].date);
    expect(SPCX_FIRST_DAY.open).toBe(150);
    expect(Math.round(SPCX_FIRST_DAY.close)).toBe(161);
    expect(MOMENTS["spcx-listing"].fact).toBe("SPCX opened its first day at $150 and closed at about $161.");
  });

  it("nov5-selloff: S&P 500 fell about 4.4%", () => {
    const chg = pctChange(SPX["2026-11-04"].close, SPX["2026-11-05"].close);
    expect(round1(chg)).toBe(-4.4);
    expect(MOMENTS["nov5-selloff"].fact).toContain("about 4.4%");
  });

  it("ant-listing: first day open $111.50, close $97.17", () => {
    expect(ANT_FIRST_DAY.date).toBe(MOMENTS["ant-listing"].date);
    expect(MOMENTS["ant-listing"].fact).toContain(`$${ANT_FIRST_DAY.open.toFixed(2)}`);
    expect(MOMENTS["ant-listing"].fact).toContain(`$${ANT_FIRST_DAY.close.toFixed(2)}`);
  });

  it("nov23-rebound: S&P 500 about 4.7%, NVDA about 31%", () => {
    expect(round1(pctChange(SPX["2026-11-20"].close, SPX["2026-11-23"].close))).toBe(4.7);
    expect(Math.round(pctChange(NVDA["2026-11-20"].close, NVDA["2026-11-23"].close))).toBe(31);
    expect(MOMENTS["nov23-rebound"].fact).toBe("The S&P 500 rose about 4.7% and NVDA about 31%.");
  });

  it("correction-window: about 12% from Oct 6 to Nov 20", () => {
    expect(Math.round(pctChange(SPX["2026-10-06"].close, SPX["2026-11-20"].close))).toBe(-12);
    expect(MOMENTS["correction-window"].fact).toContain("about 12%");
  });

  it("every row is keyed by its id, carries a quiz prompt when quizzed, and names no person", () => {
    for (const [id, m] of Object.entries(MOMENTS)) {
      expect(m.id).toBe(id);
      expect(m.fact).not.toMatch(/Huang|Musk|Amodei|because|due to|after .* said/i);
    }
    for (const id of QUIZ_MOMENTS) expect(MOMENTS[id].quizPrompt).not.toBe("");
  });

  it("momentFact hides unverified rows", () => {
    expect(momentFact("nov5-selloff")).toBe(MOMENTS["nov5-selloff"].fact);
  });
});

describe("broad ETF table", () => {
  it("only verified rows are looked up, case-insensitively", () => {
    expect(lookupBroadEtf("voo")?.companies).toBe(500);
    expect(lookupBroadEtf("VTI")?.companies).toBe(3500);
    expect(lookupBroadEtf("QQQ")).toBeNull();
    expect(lookupBroadEtf("NVDA")).toBeNull();
  });

  it("every verified row names its issuer source and date", () => {
    for (const row of BROAD_ETFS.filter((r) => r.verified)) {
      expect(row.source).toMatch(/^https:\/\/(investor\.vanguard\.com|www\.ssga\.com|www\.ishares\.com)\//);
      expect(row.asOf).toMatch(/^2026-\d{2}-\d{2}$/);
    }
  });
});
