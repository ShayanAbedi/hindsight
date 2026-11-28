import { describe, expect, it } from "vitest";
import { FONT_FILES, metricsFor } from "./fonts";
import { drawable, fitText, parseFontMetrics, textWidth } from "./text";

const black = metricsFor("display-black");
const mono = metricsFor("mono-bold");

describe("parseFontMetrics", () => {
  it("reads a monospace advance of 600 units per 1000", () => {
    expect(mono.unitsPerEm).toBe(1000);
    expect(textWidth("NVDA", mono, 100)).toBeCloseTo(240, 5);
    expect(textWidth("IIII", mono, 100)).toBeCloseTo(textWidth("WWWW", mono, 100), 5);
  });

  it("reads proportional widths from the display face", () => {
    expect(textWidth("W", black, 100)).toBeGreaterThan(textWidth("I", black, 100) * 2);
    expect(textWidth("", black, 100)).toBe(0);
  });

  it("parses every bundled face", () => {
    for (const face of Object.keys(FONT_FILES) as (keyof typeof FONT_FILES)[]) {
      expect(metricsFor(face).advance("A".codePointAt(0)!)).toBeGreaterThan(0);
    }
  });

  it("rejects something that is not a font", () => {
    expect(() => parseFontMetrics(new Uint8Array(64))).toThrow();
  });
});

describe("fitText", () => {
  const box = { metrics: black, maxWidth: 900, maxLines: 3, maxSize: 160, minSize: 72, letterSpacing: -0.02 };

  function expectInside(fit: ReturnType<typeof fitText>, maxWidth: number, maxLines: number) {
    expect(fit.lines.length).toBeLessThanOrEqual(maxLines);
    for (const line of fit.lines) expect(textWidth(line, black, fit.fontSize, box.letterSpacing)).toBeLessThanOrEqual(maxWidth);
  }

  it("keeps a short name at the largest size", () => {
    const fit = fitText({ ...box, text: "DRY POWDER" });
    expect(fit.fontSize).toBe(160);
    expectInside(fit, 900, 3);
  });

  it("shrinks a long name until it fits the lines", () => {
    const fit = fitText({ ...box, text: "DIVIDEND ARISTOCRAT", maxLines: 2 });
    expect(fit.fontSize).toBeLessThan(160);
    expect(fit.truncated).toBe(false);
    expectInside(fit, 900, 2);
  });

  it("shrinks below the minimum for one unbreakable word rather than overflow", () => {
    const fit = fitText({ ...box, text: "FULL PORT: SUPERCALIFRAGILISTIC", maxLines: 3 });
    expect(fit.truncated).toBe(false);
    expectInside(fit, 900, 3);
  });

  it("truncates with an ellipsis when even the minimum size runs out of lines", () => {
    const text = "word ".repeat(200).trim();
    const fit = fitText({ ...box, text, maxLines: 2 });
    expect(fit.truncated).toBe(true);
    expect(fit.fontSize).toBe(72);
    expect(fit.lines[1].endsWith("…")).toBe(true);
    expectInside(fit, 900, 2);
  });

  it("collapses whitespace and never returns an empty line", () => {
    const fit = fitText({ ...box, text: "  THE   SCALPER \n" });
    expect(fit.lines.join(" ")).toBe("THE SCALPER");
  });
});

describe("drawable", () => {
  it("drops characters the face cannot draw and keeps punctuation it can", () => {
    expect(drawable("Diamond hands 💎🙌 — no sells…", metricsFor("display-medium"))).toBe("Diamond hands — no sells…");
  });
});
