import { describe, expect, it } from "vitest";
import { SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { STORY_HOLDER, STORY_TRADER } from "@/lib/contracts/fixtures";
import { getDemoSummary } from "@/lib/demo";
import { toShareCard } from "../../project";
import { renderShareImage } from "../../render";
import { plateShare } from "../plate";
import { NAME_LEADING, PLATE_SPEC, ROAST_LEADING, plateLayout } from "./layout";

const SIZES = Object.keys(SHARE_IMAGE_DIMENSIONS) as ShareImageSize[];
const STORY = { trader: STORY_TRADER, holder: STORY_HOLDER } as const;

const card = (persona: "trader" | "holder"): ShareCardDraft => toShareCard(STORY[persona], { showDollars: false, look: "plate" });
/** A card from before the Trader Card existed. */
const bare = (persona: "trader" | "holder"): ShareCardDraft => {
  const draft = { ...card(persona) };
  delete draft.card;
  delete draft.traderAge;
  delete draft.rank;
  return draft;
};

/** Width and height from a PNG's IHDR chunk. */
async function pngSize(response: Response) {
  const bytes = new Uint8Array(await response.arrayBuffer());
  const view = new DataView(bytes.buffer);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

describe("plateLayout", () => {
  it("draws the finished Trader Card: six lines in order, each with its score and fact", () => {
    for (const size of SIZES) {
      const layout = plateLayout(card("trader"), size);
      expect(layout.card!.lines.map((l) => l.name)).toEqual(["Activity", "Nerve", "Patience", "Loyalty", "Range", "Income"]);
      expect(layout.card!.lines.map((l) => l.score)).toEqual([88, 81, 29, 58, 71, 34]);
      expect(layout.card!.lines[1].note).toBe("bought on 3 of the 5 worst days");
    }
  });

  it("marks one line in blue: the score they rank best on, or failing that their highest", () => {
    expect(plateLayout(card("trader"), "story").card!.marked).toBe("nerve");
    expect(plateLayout({ ...card("trader"), rank: { number: 7, of: 12, standout: null } }, "story").card!.marked).toBe("activity");
    expect(plateLayout({ ...card("trader"), rank: undefined }, "story").card!.marked).toBe("activity");
  });

  it("states trader age, the top tickers and the rank with the count it was measured against", () => {
    const layout = plateLayout(card("trader"), "story");
    expect(layout.facts.map((f) => f.label)).toEqual(["Trader age", "Top three", "Where I stand"]);
    expect(layout.facts[0].value).toBe("24");
    expect(layout.facts[1].tickers).toEqual(["NVDA", "SPCX", "AMD"]);
    expect(layout.facts[2].text!.lines.join(" ")).toBe("Top 10% for Nerve, among 212 recaps");
    expect(layout.card!.number).toBe("No. 0007");
  });

  it("gives the recap number in place of a rank when there is no standout, and neither when there is no rank", () => {
    const unranked = plateLayout({ ...card("trader"), rank: { number: 7, of: 12, standout: null } }, "square");
    expect(unranked.facts.map((f) => f.label)).toEqual(["Trader age", "Top three", "Recap number"]);
    expect(unranked.facts[2].value).toBe("No. 0007");

    const numberless = plateLayout({ ...card("trader"), rank: null }, "square");
    expect(numberless.facts.map((f) => f.label)).toEqual(["Trader age", "Top three"]);
    expect(numberless.card!.number).toBeNull();
  });

  it("draws a holdings card from what a holder has", () => {
    const layout = plateLayout(card("holder"), "story");
    expect(layout.facts.map((f) => f.label)).toEqual(["Trader age", "Holding", "Where I stand"]);
    expect(layout.card!.marked).toBe("patience");
  });

  it("draws a card made before the Trader Card existed without it", () => {
    for (const size of SIZES) {
      const layout = plateLayout(bare("trader"), size);
      expect(layout.card).toBeNull();
      expect(layout.name.lines.length).toBeGreaterThan(0);
      expect(layout.facts.map((f) => f.label)).toEqual(["Trades", "Top three", "Busiest"]);
    }
    expect(plateLayout(bare("holder"), "og").facts.map((f) => f.label)).toEqual(["Position", "Holding"]);
  });

  it("never draws a dollar amount, even for a card that carries the dollars block", () => {
    const opted = toShareCard(STORY_TRADER, { showDollars: true, look: "plate" });
    expect(opted.dollars).not.toBeNull();
    for (const size of SIZES) {
      const json = JSON.stringify(plateLayout(opted, size));
      expect(json).not.toMatch(/[$€£]|USD|12,?480|184/);
    }
  });

  it("fits the longest archetype names inside their box at every size", () => {
    const names: ShareCardDraft["archetype"][] = [
      { id: "dividend-aristocrat", name: "Dividend Aristocrat", ticker: null },
      { id: "full-port", name: "Full Port: NVDA", ticker: "NVDA" },
      { id: "knife-catcher", name: "The Knife Catcher", ticker: null },
    ];
    for (const archetype of names) {
      for (const size of SIZES) {
        for (const make of [card, bare]) {
          const draft = { ...make("trader"), archetype };
          const layout = plateLayout(draft, size);
          const box = layout.card ? PLATE_SPEC[size].name : PLATE_SPEC[size].nameAlone;
          expect(layout.name.lines.length).toBeLessThanOrEqual(box.maxLines);
          expect(layout.name.fontSize).toBeGreaterThanOrEqual(box.minSize);
          expect(layout.name.lines.join(" ")).toBe(archetype.name);
        }
      }
    }
  });

  it("keeps the whole roast, never cutting it", () => {
    for (const persona of ["trader", "holder"] as const) {
      for (const size of SIZES) {
        const c = card(persona);
        expect(plateLayout(c, size).roast.lines.join(" ")).toBe(c.roast);
      }
    }
  });

  it("shrinks a long roast under a two-line name so the story still has room for the card", () => {
    const long = { ...card("trader"), archetype: { id: "dividend-aristocrat" as const, name: "Dividend Aristocrat", ticker: null }, roast: `${STORY_TRADER.roast.text} ${STORY_TRADER.roast.text} And then you did it again.` };
    const layout = plateLayout(long, "story");
    const words = layout.name.lines.length * layout.name.fontSize * NAME_LEADING + layout.roast.lines.length * layout.roast.fontSize * ROAST_LEADING;
    expect(layout.roast.lines.join(" ")).toBe(long.roast);
    expect(words).toBeLessThanOrEqual(590);
  });

  it("keeps each line's note on one line beside the bar, on the size that shows notes", () => {
    const base = card("holder");
    const long = { ...base, card: { lines: base.card!.lines.map((l) => ({ ...l, note: "sold nothing at all through the whole of the spring correction" })) } };
    for (const line of plateLayout(long, "story").card!.lines) {
      expect(line.noteText!.lines).toHaveLength(1);
      expect(line.noteText!.fontSize).toBeLessThanOrEqual(Math.round(PLATE_SPEC.story.label * 1.05));
    }
    expect(plateLayout(base, "story").card!.lines[1].noteText!.lines[0]).toBe("sold nothing through the correction");
    expect(plateLayout(base, "square").card!.lines[1].noteText).toBeNull();
  });

  it("carries the coverage stamp when coverage is short", () => {
    expect(plateLayout({ ...card("trader"), coverageLabel: "since Mar 3" }, "og").header).toContain("SINCE MAR 3");
    expect(plateLayout(card("trader"), "og").header).not.toContain("SINCE");
  });
});

describe("plateShare", () => {
  it("is the look the renderer uses for a plate card", () => {
    expect(plateShare).toBeDefined();
    expect(plateShare!.fonts().map((f) => f.name)).toEqual(expect.arrayContaining(["Instrument Serif", "Inter Tight", "IBM Plex Mono"]));
  });

  it("draws all three sizes at their own dimensions, with and without the Trader Card", async () => {
    for (const persona of ["trader", "holder"] as const) {
      for (const size of SIZES) {
        expect(await pngSize(renderShareImage(card(persona), size))).toEqual(SHARE_IMAGE_DIMENSIONS[size]);
        expect(await pngSize(renderShareImage(bare(persona), size))).toEqual(SHARE_IMAGE_DIMENSIONS[size]);
      }
    }
  }, 60_000);

  it("draws today's demo people, who have no Trader Card yet", async () => {
    for (const persona of ["trader", "holder"] as const) {
      const demo = toShareCard(getDemoSummary(persona), { showDollars: false, look: "plate" });
      expect(await pngSize(renderShareImage(demo, "story"))).toEqual(SHARE_IMAGE_DIMENSIONS.story);
    }
  }, 60_000);
});
