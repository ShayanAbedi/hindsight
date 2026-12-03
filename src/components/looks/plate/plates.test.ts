import { describe, expect, it } from "vitest";
import { SLIDE_ORDER, type SlideId } from "@/lib/contracts";
import { opensChapter, plateFor } from "./plates";

const openers = (deck: SlideId[]) => deck.filter((id) => opensChapter(deck, id));

describe("opensChapter", () => {
  it("marks the first slide of each chapter in the full deck", () => {
    expect(openers([...SLIDE_ORDER])).toEqual(["opener", "trade-count", "worst-days", "clock", "finale"]);
  });

  it("moves to the next slide when a chapter's usual first slide is missing", () => {
    const deck: SlideId[] = ["opener", "holdings", "ticker-race", "top-ticker", "listings", "halves", "finale"];
    expect(openers(deck)).toEqual(["opener", "ticker-race", "listings", "halves", "finale"]);
  });

  it("marks one slide per chapter in a short holdings deck", () => {
    const deck: SlideId[] = ["opener", "holdings", "allocation", "held-through", "trader-age", "finale"];
    expect(openers(deck)).toEqual(["opener", "held-through", "trader-age", "finale"]);
  });

  it("is false for a slide that is not in the deck", () => {
    expect(opensChapter(["opener", "finale"], "clock")).toBe(false);
  });
});

describe("plateFor", () => {
  const deck = [...SLIDE_ORDER];

  it("is blue while a chapter's first lead-in plays, and cream once its content is up", () => {
    expect(plateFor(deck, "trade-count", true)).toBe("blue");
    expect(plateFor(deck, "trade-count", false)).toBeNull();
  });

  it("stays cream through the lead-in of a slide inside a chapter", () => {
    expect(plateFor(deck, "top-ticker", true)).toBeNull();
  });

  it("keeps the finale blue from its lead-in to its last frame", () => {
    expect(plateFor(deck, "finale", true)).toBe("blue");
    expect(plateFor(deck, "finale", false)).toBe("blue");
  });

  it("keeps the finale blue with no deck to place it in", () => {
    expect(plateFor([], "finale", false)).toBe("blue");
  });
});
