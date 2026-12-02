import { describe, expect, it } from "vitest";
import { PLATE_FONT_FILES, plateFonts, plateMetrics } from "./fonts";

describe("the share images' fonts", () => {
  it("carry the serif upright and in italic, for the wordmark", () => {
    const serif = plateFonts().filter((f) => f.name === "Instrument Serif");
    expect(serif.map((f) => f.style).sort()).toEqual(["italic", "normal"]);
    expect(serif.every((f) => f.weight === 400)).toBe(true);
  });

  it("carry every other face upright only", () => {
    const others = plateFonts().filter((f) => f.name !== "Instrument Serif");
    expect(others.length).toBeGreaterThan(0);
    expect(others.every((f) => f.style === "normal")).toBe(true);
  });

  it("hand the renderer one readable file per face", () => {
    const fonts = plateFonts();
    expect(fonts).toHaveLength(Object.keys(PLATE_FONT_FILES).length);
    // 0x00010000: a TrueType file, which the renderer can read. It cannot read WOFF2.
    for (const font of fonts) expect(new DataView(font.data).getUint32(0)).toBe(0x00010000);
  });

  it("can measure the italic", () => {
    expect(plateMetrics("serif-italic").unitsPerEm).toBeGreaterThan(0);
  });
});
