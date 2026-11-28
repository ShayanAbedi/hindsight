import { describe, expect, it } from "vitest";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import type { MarketMoment, RecapSummary } from "@/lib/contracts";
import {
  bigDayVerb,
  fitSize,
  formatCount,
  formatMoney,
  momentText,
  numberWord,
  ordinal,
  periodLabel,
  playableSlides,
  plural,
  receipt,
  shortDate,
} from "./format";

describe("dates and coverage", () => {
  it("prints short dates without a timezone shift", () => {
    expect(shortDate("2026-11-05")).toBe("Nov 5");
    expect(shortDate("2026-01-01")).toBe("Jan 1");
    expect(shortDate("2026-12-31")).toBe("Dec 31");
  });

  it('says "your 2026" unless coverage is under six months', () => {
    expect(periodLabel(SAMPLE_TRADER.coverage)).toBe("your 2026");
    expect(periodLabel({ start: "2026-08-04", end: "2026-12-01", fullYear: false, showSince: true })).toBe("since Aug 4");
    // Partial coverage that still starts before July keeps "your 2026" (ADR 0004).
    expect(periodLabel({ start: "2026-03-02", end: "2026-12-01", fullYear: false, showSince: false })).toBe("your 2026");
  });
});

describe("numbers", () => {
  it("groups thousands", () => {
    expect(formatCount(1234)).toBe("1,234");
    expect(formatCount(7)).toBe("7");
  });

  it("spells out small numbers only", () => {
    expect(numberWord(0)).toBe("zero");
    expect(numberWord(3)).toBe("three");
    expect(numberWord(12)).toBe("twelve");
    expect(numberWord(13)).toBe("13");
  });

  it("pluralises", () => {
    expect(plural(1, "trade")).toBe("trade");
    expect(plural(2, "trade")).toBe("trades");
    expect(plural(0, "trade")).toBe("trades");
    expect(plural(2, "payer", "payers")).toBe("payers");
  });

  it("writes ordinals", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 31].map(ordinal)).toEqual([
      "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "31st",
    ]);
  });

  it("formats money in the person's currency, labelled with its code", () => {
    expect(formatMoney(12480, "USD")).toEqual({ text: "$12,480", code: "USD" });
    expect(formatMoney(26.65, "USD")).toEqual({ text: "$26.65", code: "USD" });
    expect(formatMoney(184.32, "CAD")).toEqual({ text: "$184.32", code: "CAD" });
    expect(formatMoney(1500.4, "EUR")).toEqual({ text: "€1,500", code: "EUR" });
  });

  it("falls back to a plain number for a missing or odd currency", () => {
    expect(formatMoney(26.65, null)).toEqual({ text: "26.65", code: null });
    expect(formatMoney(26.65, "NOT-A-CODE")).toEqual({ text: "26.65", code: "NOT-A-CODE" });
  });

  it("shrinks long numerals to fit the width", () => {
    expect(fitSize("21", 40)).toBe(40);
    // 3 heavy digits at 0.72em each fill 86cqw at about 40cqw.
    expect(fitSize("212", 50)).toBeCloseTo(39.8, 1);
    expect(fitSize("12,480,000", 40)).toBeLessThan(20);
  });
});

describe("quiz receipts", () => {
  it("reads like a receipt when the answer does not match", () => {
    expect(receipt({ said: "held", matches: false }, { action: "bought", buys: 3, sells: 0 })).toEqual({
      said: "You said you held.",
      did: "You bought three things.",
      matches: false,
    });
    expect(receipt({ said: "sold", matches: false }, { action: "bought", buys: 1, sells: 0 }).did).toBe("You bought one thing.");
  });

  it("confirms a matching answer", () => {
    expect(receipt({ said: "bought", matches: true }, { action: "bought", buys: 7, sells: 0 }).did).toBe(
      "You did. Seven buys.",
    );
    expect(receipt({ said: "held", matches: true }, { action: "nothing", buys: 0, sells: 0 }).did).toBe(
      "You really did. Not one trade.",
    );
    expect(receipt({ said: "not-watching", matches: true }, { action: "nothing", buys: 0, sells: 0 })).toMatchObject({
      said: "You said you weren't watching.",
      did: "Your account agrees. Not one trade.",
    });
  });

  it("celebrates doing nothing even against the answer", () => {
    expect(receipt({ said: "sold", matches: false }, { action: "nothing", buys: 0, sells: 0 }).did).toBe(
      "You didn't trade at all. Even better.",
    );
  });

  it("covers both directions in one day", () => {
    expect(receipt({ said: "bought", matches: false }, { action: "both", buys: 4, sells: 2 }).did).toBe(
      "You bought four things and sold two.",
    );
  });

  it("reads day-one listing receipts without counts", () => {
    expect(receipt({ said: "held", matches: false }, { action: "bought" }).did).toBe("You bought.");
    expect(receipt({ said: "bought", matches: true }, { action: "bought" }).did).toBe("You did.");
  });

  it("describes the day's action", () => {
    expect(bigDayVerb({ action: "bought", buys: 7, sells: 0 })).toBe("buys");
    expect(bigDayVerb({ action: "sold", buys: 0, sells: 1 })).toBe("sell");
    expect(bigDayVerb({ action: "both", buys: 3, sells: 2 })).toBe("trades");
  });
});

describe("market facts", () => {
  const unverified: MarketMoment = {
    id: "nov5-selloff",
    date: "2026-11-05",
    title: "The worst day of the year",
    quizPrompt: "",
    fact: "The index fell.",
    verified: false,
  };

  it("prints only the date for an unverified moment", () => {
    expect(momentText(unverified)).toEqual({ date: "Nov 5", endDate: null, title: null, fact: null });
  });

  it("prints the title and fact once verified", () => {
    expect(momentText({ ...unverified, verified: true, endDate: "2026-11-20" })).toEqual({
      date: "Nov 5",
      endDate: "Nov 20",
      title: "The worst day of the year",
      fact: "The index fell.",
    });
  });
});

describe("playable slides", () => {
  it("keeps the fixtures' slides as listed", () => {
    expect(playableSlides(SAMPLE_TRADER)).toEqual(SAMPLE_TRADER.slides);
    expect(playableSlides(SAMPLE_HOLDER)).toEqual(SAMPLE_HOLDER.slides);
  });

  it("drops a listed slide whose section is missing instead of crashing", () => {
    const broken: RecapSummary = { ...SAMPLE_TRADER, fees: null };
    expect(playableSlides(broken)).not.toContain("fees");
    expect(playableSlides(broken).at(-1)).toBe("finale");
  });

  it("drops unknown ids and always ends on the finale", () => {
    const odd = { ...SAMPLE_HOLDER, slides: ["opener", "mystery", "holdings"] } as unknown as RecapSummary;
    expect(playableSlides(odd)).toEqual(["opener", "holdings", "finale"]);
  });
});
