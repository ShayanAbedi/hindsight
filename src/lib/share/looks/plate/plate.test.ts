import { describe, expect, it } from "vitest";
import { SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { getDemoSummary } from "@/lib/demo";
import { toShareCard } from "../../project";
import { renderShareImage } from "../../render";
import { plateShare } from "../plate";
import { plateLayout, PLATE_SPEC } from "./layout";

const SIZES = Object.keys(SHARE_IMAGE_DIMENSIONS) as ShareImageSize[];

const card = (persona: "trader" | "holder", showDollars = false): ShareCardDraft => toShareCard(getDemoSummary(persona), { showDollars, look: "plate" });

/** Width and height from a PNG's IHDR chunk. */
async function pngSize(response: Response) {
  const bytes = new Uint8Array(await response.arrayBuffer());
  const view = new DataView(bytes.buffer);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

describe("plateLayout", () => {
  it("makes the piece the hero when the card carries one", () => {
    for (const size of SIZES) expect(plateLayout(card("trader"), size).piece).not.toBeNull();
  });

  it("draws a card made before the piece existed without it", () => {
    const old = { ...card("trader"), piece: undefined };
    for (const size of SIZES) {
      const layout = plateLayout(old, size);
      expect(layout.piece).toBeNull();
      expect(layout.name.lines.length).toBeGreaterThan(0);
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
        for (const withPiece of [true, false]) {
          const base = { ...card("trader"), archetype };
          const layout = plateLayout(withPiece ? base : { ...base, piece: undefined }, size);
          const box = PLATE_SPEC[size].name;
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

  it("states counts and tickers, and dollars only when the card carries them", () => {
    const trader = plateLayout(card("trader"), "story");
    expect(trader.stats.map((s) => s.label)).toEqual(["Trades", "Top three", "Busiest"]);
    expect(trader.stats[0].value).toBe("150");
    expect(trader.dollars).toEqual([]);

    const holder = plateLayout(card("holder"), "story");
    expect(holder.stats.map((s) => s.label)).toEqual(["Position", "Holding"]);

    const opted = plateLayout(card("trader", true), "story");
    expect(opted.dollars.map((d) => d.label)).toEqual(["Biggest buy", "Dividends"]);
    expect(JSON.stringify(trader)).not.toContain("$");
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

  it("draws all three sizes at their own dimensions, with and without the piece", async () => {
    for (const persona of ["trader", "holder"] as const) {
      for (const size of SIZES) {
        const withPiece = card(persona, true);
        expect(await pngSize(renderShareImage(withPiece, size))).toEqual(SHARE_IMAGE_DIMENSIONS[size]);
        expect(await pngSize(renderShareImage({ ...withPiece, piece: undefined }, size))).toEqual(SHARE_IMAGE_DIMENSIONS[size]);
      }
    }
  }, 60_000);
});
