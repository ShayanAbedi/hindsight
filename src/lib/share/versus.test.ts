import { describe, expect, it } from "vitest";
import type { ScoreId, ShareCardDraft } from "@/lib/contracts";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import { toShareCard } from "./project";
import { cardIdFromInput, cardLabel, cleanShareName, compareCards, verdict } from "./versus";

const trader = toShareCard(SAMPLE_TRADER, { showDollars: false });
const holder = toShareCard(SAMPLE_HOLDER, { showDollars: false });

const withScores = (scores: Partial<Record<ScoreId, number>>): ShareCardDraft => ({
  ...trader,
  card: { lines: trader.card!.lines.map((l) => ({ ...l, score: scores[l.id] ?? l.score })) },
});

describe("compareCards", () => {
  it("scores the six Trader Card lines in order, the higher score taking each", () => {
    const vs = compareCards(trader, holder)!;
    expect(vs.lines.map((l) => l.id)).toEqual(["activity", "nerve", "patience", "loyalty", "range", "income"]);
    expect(vs.lines.map((l) => [l.a, l.b])).toEqual([[88, 2], [81, 90], [29, 99], [58, 97], [71, 4], [34, 41]]);
    expect(vs.lines.map((l) => l.winner)).toEqual(["a", "b", "b", "b", "a", "b"]);
    expect(vs.tally).toEqual({ a: 2, b: 4, draws: 0 });
    expect(vs.winner).toBe("b");
  });

  it("is the mirror image when the two are swapped", () => {
    const vs = compareCards(holder, trader)!;
    expect(vs.tally).toEqual({ a: 4, b: 2, draws: 0 });
    expect(vs.winner).toBe("a");
  });

  it("calls an equal score a draw on that line, and equal tallies a draw overall", () => {
    const same = compareCards(trader, trader)!;
    expect(same.lines.every((l) => l.winner === "draw")).toBe(true);
    expect(same.tally).toEqual({ a: 0, b: 0, draws: 6 });
    expect(same.winner).toBe("draw");

    const split = compareCards(trader, withScores({ activity: 89, nerve: 80 }))!;
    expect(split.tally).toEqual({ a: 1, b: 1, draws: 4 });
    expect(split.winner).toBe("draw");
  });

  it("compares whole scores between 0 and 99", () => {
    const vs = compareCards(withScores({ activity: 88.4, nerve: 140 }), withScores({ activity: 88, nerve: 99 }))!;
    expect(vs.lines[0]).toMatchObject({ a: 88, b: 88, winner: "draw" });
    expect(vs.lines[1]).toMatchObject({ a: 99, b: 99, winner: "draw" });
  });

  it("cannot compare a card without a full Trader Card", () => {
    const bare = { ...trader, card: undefined };
    const partial = { ...trader, card: { lines: trader.card!.lines.slice(0, 5) } };
    expect(compareCards(bare, holder)).toBeNull();
    expect(compareCards(holder, bare)).toBeNull();
    expect(compareCards(partial, holder)).toBeNull();
  });

  it("carries each side's fact for the line and never a dollar amount", () => {
    const opted = toShareCard(SAMPLE_TRADER, { showDollars: true });
    const vs = compareCards(opted, holder)!;
    expect(vs.lines[1]).toMatchObject({ name: "Nerve", aNote: "bought on 3 of the 5 worst days", bNote: "sold nothing through the correction" });
    expect(JSON.stringify(vs)).not.toMatch(/[$€£]|USD|12,?480|184/);
  });
});

describe("verdict", () => {
  it("names who took it, by name when the card has one", () => {
    const vs = compareCards(trader, holder)!;
    expect(verdict(vs, { ...trader, name: "Sam" }, holder)).toBe("Diamond Hands takes it, 4–2.");
    expect(verdict(compareCards(holder, trader)!, { ...holder, name: "Sam" }, trader)).toBe("Sam takes it, 4–2.");
    expect(verdict(compareCards(trader, trader)!, trader, trader)).toBe("A draw, 0–0.");
  });
});

describe("cardLabel", () => {
  it("is the name on the card, or the archetype without one", () => {
    expect(cardLabel({ ...trader, name: "Sam" })).toBe("Sam");
    expect(cardLabel(trader)).toBe("The Knife Catcher");
  });
});

describe("cleanShareName", () => {
  it("trims and collapses spaces", () => {
    expect(cleanShareName("  Sam   B. ")).toEqual({ ok: true, name: "Sam B." });
  });
  it("takes letters in any script, digits, spaces, dots, dashes and underscores", () => {
    expect(cleanShareName("Zoë_99-x.")).toEqual({ ok: true, name: "Zoë_99-x." });
    expect(cleanShareName("شایان")).toEqual({ ok: true, name: "شایان" });
  });
  it("treats an empty name as no name", () => {
    expect(cleanShareName("   ")).toEqual({ ok: true, name: null });
    expect(cleanShareName("")).toEqual({ ok: true, name: null });
  });
  it("refuses anything else, and anything over twenty characters", () => {
    expect(cleanShareName("<b>Sam</b>").ok).toBe(false);
    expect(cleanShareName("sam@example.com").ok).toBe(false);
    expect(cleanShareName("$12,480").ok).toBe(false);
    expect(cleanShareName("a".repeat(21)).ok).toBe(false);
    expect(cleanShareName("a".repeat(20)).ok).toBe(true);
  });
});

describe("cardIdFromInput", () => {
  it("reads a card id from a share link, a challenge link, a head-to-head link or the id itself", () => {
    expect(cardIdFromInput("https://example.com/s/abc123XYZ_-")).toBe("abc123XYZ_-");
    expect(cardIdFromInput(" http://localhost:3000/vs/abc123XYZ ")).toBe("abc123XYZ");
    expect(cardIdFromInput("example.com/s/abc123XYZ?ref=share")).toBe("abc123XYZ");
    expect(cardIdFromInput("https://example.com/vs/first111/second222")).toBe("second222");
    expect(cardIdFromInput("abc123XYZ")).toBe("abc123XYZ");
  });
  it("gives null for anything that is not one", () => {
    expect(cardIdFromInput("")).toBeNull();
    expect(cardIdFromInput("https://example.com/privacy")).toBeNull();
    expect(cardIdFromInput("ab")).toBeNull();
    expect(cardIdFromInput("javascript:alert(1)")).toBeNull();
  });
});
