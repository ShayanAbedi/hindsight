import { describe, expect, it } from "vitest";
import { SHARE_DESIGNS, SHARE_IMAGE_DIMENSIONS, SHARE_PALETTES, type ShareCardDraft, type ShareDesign, type ShareImageSize } from "@/lib/contracts";
import { STORY_HOLDER, STORY_TRADER } from "@/lib/contracts/fixtures";
import { toShareCard } from "../../project";
import { renderShareImage, renderVersusImage } from "../../render";
import { cardFacts, shortFacts } from "./facts";
import { posterLayout } from "./poster";
import { slipLayout } from "./slip";
import { tilesLayout } from "./tiles";
import { versusLayout } from "./versus";

const SIZES = Object.keys(SHARE_IMAGE_DIMENSIONS) as ShareImageSize[];
const STORY = { trader: STORY_TRADER, holder: STORY_HOLDER } as const;
const PRIVATE = /[$€£]|USD|12,?480|184|312/;

const card = (persona: "trader" | "holder", extra: Partial<ShareCardDraft> = {}): ShareCardDraft => ({
  ...toShareCard(STORY[persona], { showDollars: false, look: "plate" }),
  ...extra,
});
/** A card from before the Trader Card existed. */
const bare = (persona: "trader" | "holder"): ShareCardDraft => {
  const draft = { ...card(persona) };
  delete draft.card;
  delete draft.traderAge;
  delete draft.rank;
  return draft;
};

/** Every layout the three new designs compute, keyed by design. */
const LAYOUTS = {
  poster: posterLayout,
  index: tilesLayout,
  slip: slipLayout,
} satisfies Record<Exclude<ShareDesign, "plate">, (card: ShareCardDraft, size: ShareImageSize) => unknown>;
const NEW_DESIGNS = Object.keys(LAYOUTS) as (keyof typeof LAYOUTS)[];

async function pngSize(response: Response) {
  const bytes = new Uint8Array(await response.arrayBuffer());
  const view = new DataView(bytes.buffer);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

describe("cardFacts", () => {
  it("says what the card says, in the six lines' fixed order", () => {
    const facts = cardFacts(card("trader"));
    expect(facts.lines.map((l) => l.name)).toEqual(["Activity", "Nerve", "Patience", "Loyalty", "Range", "Income"]);
    expect(facts.count).toEqual({ label: "Trades", value: "212" });
    expect(facts.tickers).toEqual({ label: "Top three", symbols: ["NVDA", "SPCX", "AMD"] });
    expect(facts.traderAge).toBe("24");
    expect(facts.busiest).toBe("Nov");
    expect(facts.marked).toBe("nerve");
    expect(facts.standing).toBe("Top 10% for Nerve, among 212 recaps");
    expect(facts.number).toBe("No. 0007");
  });

  it("counts positions for a holder and marks the highest score when there is no rank", () => {
    const facts = cardFacts(card("holder", { rank: null }));
    expect(facts.holder).toBe(true);
    expect(facts.count).toEqual({ label: "Position", value: "1" });
    expect(facts.tickers).toEqual({ label: "Holding", symbols: ["VOO"] });
    expect(facts.marked).toBe("patience");
    expect(facts.standing).toBeNull();
    expect(facts.number).toBeNull();
  });

  it("has no lines, age or standing for a card made before the Trader Card", () => {
    const facts = cardFacts(bare("trader"));
    expect(facts.lines).toEqual([]);
    expect(facts.marked).toBeNull();
    expect(facts.best).toBeNull();
    expect(facts.traderAge).toBeNull();
    expect(shortFacts(facts, 4).map((f) => f.label)).toEqual(["Trades", "Top ticker", "Busiest month"]);
  });

  it("never reads the dollars block", () => {
    const opted = toShareCard(STORY_TRADER, { showDollars: true, look: "plate" });
    expect(opted.dollars).not.toBeNull();
    expect(JSON.stringify(cardFacts(opted))).not.toMatch(PRIVATE);
  });
});

describe("the Poster, Index and Slip layouts", () => {
  it("never draw a dollar amount, even for a card that carries the dollars block", () => {
    for (const persona of ["trader", "holder"] as const) {
      const opted = toShareCard(STORY[persona], { showDollars: true, look: "plate" });
      expect(opted.dollars).not.toBeNull();
      for (const design of NEW_DESIGNS) {
        for (const size of SIZES) {
          expect(JSON.stringify(LAYOUTS[design](opted, size)), `${design} ${size} ${persona}`).not.toMatch(PRIVATE);
        }
      }
    }
  });

  it("keep the whole archetype name, at every size, for the longest names", () => {
    const names: ShareCardDraft["archetype"][] = [
      { id: "dividend-aristocrat", name: "Dividend Aristocrat", ticker: null },
      { id: "full-port", name: "Full Port: NVDA", ticker: "NVDA" },
      { id: "knife-catcher", name: "The Knife Catcher", ticker: null },
    ];
    for (const archetype of names) {
      for (const design of NEW_DESIGNS) {
        for (const size of SIZES) {
          for (const draft of [card("trader", { archetype }), { ...bare("trader"), archetype }]) {
            expect(LAYOUTS[design](draft, size).name.lines.join(" "), `${design} ${size}`).toBe(archetype.name);
          }
        }
      }
    }
  });

  it("keep the whole roast where they print one, never cutting it", () => {
    const long = `${STORY_TRADER.roast.text} ${STORY_TRADER.roast.text} And then you did it again.`;
    for (const size of SIZES) {
      for (const draft of [card("trader"), card("holder"), card("trader", { roast: long })]) {
        expect(posterLayout(draft, size).roast.lines.join(" ")).toBe(draft.roast);
        expect(slipLayout(draft, size).roast.lines.join(" ")).toBe(draft.roast);
      }
    }
  });
});

describe("posterLayout", () => {
  it("heads the name with the recap number and where the card stands", () => {
    expect(posterLayout(card("trader"), "story").kicker).toBe("NO. 0007 · TOP 10% FOR NERVE");
    expect(posterLayout(card("trader", { rank: { number: 7, of: 12, standout: null } }), "story").kicker).toBe("NO. 0007 · BEST SCORE: ACTIVITY 88");
    expect(posterLayout(card("trader", { rank: null }), "story").kicker).toBe("BEST SCORE: ACTIVITY 88");
    expect(posterLayout(bare("trader"), "story").kicker).toBe("TRADER CARD · 2026");
  });

  it("sets three facts at the foot: the count, the top ticker and trader age", () => {
    expect(posterLayout(card("trader"), "square").foot).toEqual([
      { label: "Trades", value: "212" },
      { label: "Top ticker", tickers: ["NVDA"] },
      { label: "Trader age", value: "24" },
    ]);
    expect(posterLayout(card("holder"), "square").foot.map((f) => f.label)).toEqual(["Position", "Holding", "Trader age"]);
  });
});

describe("tilesLayout (the Index design)", () => {
  it("fills four tiles and puts the best score on the accent", () => {
    const layout = tilesLayout(card("trader"), "story");
    expect(layout.tiles.map((t) => t.label)).toEqual(["Trades", "Top ticker", "Trader age", "Best score"]);
    expect(layout.tiles.map((t) => t.value)).toEqual(["212", "NVDA", "24", "81"]);
    expect(layout.tiles.filter((t) => t.accent).map((t) => t.sub)).toEqual(["Nerve"]);
    expect(layout.wide!.text!.lines.join(" ")).toBe("Top 10% for Nerve, among 212 recaps");
  });

  it("gives the recap number in the wide tile when there is no standout, and drops the tile with no rank", () => {
    expect(tilesLayout(card("trader", { rank: { number: 7, of: 12, standout: null } }), "square").wide).toMatchObject({ value: "No. 0007" });
    expect(tilesLayout(card("trader", { rank: null }), "square").wide).toBeNull();
  });

  it("draws a holder's card and a card with no Trader Card from what they have", () => {
    expect(tilesLayout(card("holder"), "og").tiles.map((t) => t.label)).toEqual(["Position", "Holding", "Trader age", "Best score"]);
    const old = tilesLayout(bare("trader"), "og");
    expect(old.tiles.every((t) => !t.accent)).toBe(true);
    expect(old.tiles.map((t) => t.label)).toEqual(expect.arrayContaining(["Trades", "Top ticker"]));
    expect(old.wide).toBeNull();
  });
});

describe("slipLayout", () => {
  it("itemises the year, then the six scores with the best one marked", () => {
    const layout = slipLayout(card("trader"), "story");
    expect(layout.items).toEqual([
      { label: "Trades", value: "212" },
      { label: "Top ticker", value: "NVDA" },
      { label: "Trader age", value: "24" },
      { label: "Busiest month", value: "NOV" },
    ]);
    expect(layout.scores.map((s) => `${s.label} ${s.value}`)).toEqual(["Activity 88", "Nerve 81", "Patience 29", "Loyalty 58", "Range 71", "Income 34"]);
    expect(layout.scores.filter((s) => s.marked).map((s) => s.label)).toEqual(["Nerve"]);
    expect(layout.stamp).toContain("0007");
    expect(layout.foot!.toUpperCase()).toContain("TOP 10% FOR NERVE");
  });

  it("has no stamp number or standing line without a rank, and no scores without a Trader Card", () => {
    const unranked = slipLayout(card("holder", { rank: null }), "square");
    expect(unranked.stamp).not.toMatch(/\d{4}.*\d{4}/);
    expect(unranked.foot).toBeNull();
    expect(unranked.scores).toHaveLength(6);
    expect(slipLayout(bare("holder"), "square").scores).toEqual([]);
  });
});

describe("versusLayout", () => {
  const sam = card("trader", { name: "Sam B." });
  const riley = card("holder");

  it("names each side, counts the lines and says who took it", () => {
    const layout = versusLayout(sam, riley)!;
    expect(layout.a.label.lines.join(" ")).toBe("Sam B.");
    expect(layout.a.sub).toBe("THE KNIFE CATCHER");
    expect(layout.b.label.lines.join(" ")).toBe("Diamond Hands");
    expect(layout.b.sub).toBe("2026 TRADER CARD");
    // Activity and Range to the trader; Nerve, Patience, Loyalty and Income to the holder.
    expect(layout.tally).toBe("4–2");
    expect(layout.verdict).toBe("DIAMOND HANDS TAKES IT");
    expect(JSON.stringify(layout)).not.toMatch(PRIVATE);
  });

  it("calls a draw a draw", () => {
    const layout = versusLayout(sam, sam)!;
    expect(layout.tally).toBe("0–0");
    expect(layout.verdict).toBe("A DRAW");
  });

  it("falls back to the archetype for a name the serif cannot draw", () => {
    const layout = versusLayout(card("trader", { name: "山田" }), riley)!;
    expect(layout.a.label.lines.join(" ")).toBe("The Knife Catcher");
  });

  it("is null when either card has no Trader Card", () => {
    expect(versusLayout(sam, bare("holder"))).toBeNull();
    expect(versusLayout(bare("trader"), riley)).toBeNull();
  });
});

describe("the share images", () => {
  it("draw every design in every palette at every size, at that size's dimensions", async () => {
    for (const design of SHARE_DESIGNS) {
      for (const palette of SHARE_PALETTES) {
        for (const size of SIZES) {
          const image = renderShareImage(card("trader", { design, palette }), size);
          expect(await pngSize(image), `${design} ${palette} ${size}`).toEqual(SHARE_IMAGE_DIMENSIONS[size]);
        }
      }
    }
  }, 240_000);

  it("draw a holder's card in every design and palette", async () => {
    for (const design of SHARE_DESIGNS) {
      for (const [i, palette] of SHARE_PALETTES.entries()) {
        const size = SIZES[i % SIZES.length];
        const image = renderShareImage(card("holder", { design, palette }), size);
        expect(await pngSize(image), `${design} ${palette} ${size}`).toEqual(SHARE_IMAGE_DIMENSIONS[size]);
      }
    }
  }, 120_000);

  it("draw every design with no rank, and for a card made before the Trader Card", async () => {
    for (const design of SHARE_DESIGNS) {
      for (const size of SIZES) {
        for (const draft of [card("trader", { rank: null }), card("holder", { rank: { number: 3, of: 4, standout: null } }), bare("trader"), bare("holder")]) {
          expect(await pngSize(renderShareImage({ ...draft, design, palette: "ink" }, size)), `${design} ${size}`).toEqual(SHARE_IMAGE_DIMENSIONS[size]);
        }
      }
    }
  }, 240_000);

  it("draw the head to head at the link-preview size, or nothing when the cards cannot be compared", async () => {
    const image = renderVersusImage(card("trader", { name: "Sam B." }), card("holder"));
    expect(await pngSize(image!)).toEqual(SHARE_IMAGE_DIMENSIONS.og);
    expect(renderVersusImage(card("trader"), bare("holder"))).toBeNull();
  }, 60_000);
});
