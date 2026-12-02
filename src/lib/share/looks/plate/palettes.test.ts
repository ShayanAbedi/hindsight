import { describe, expect, it } from "vitest";
import { SHARE_PALETTES } from "@/lib/contracts";
import { PALETTES, contrast } from "./palettes";

describe("contrast", () => {
  it("matches the WCAG reference values", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#FFFFFF")).toBeCloseTo(4.48, 2);
    expect(contrast("#123456", "#123456")).toBe(1);
  });
});

describe("PALETTES", () => {
  it("has every palette the contract names, as six-digit hex colours", () => {
    expect(Object.keys(PALETTES).sort()).toEqual([...SHARE_PALETTES].sort());
    for (const palette of Object.values(PALETTES)) for (const colour of Object.values(palette)) expect(colour).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("keeps the Paper palette as the look's own colours", () => {
    expect(PALETTES.paper).toMatchObject({ ground: "#F5F4F0", sheet: "#FBFAF7", ink: "#161616", grey: "#66645F", mark: "#1F3BDB" });
  });

  it.each(SHARE_PALETTES)("%s: text reads at 4.5:1 or better wherever it is set", (id) => {
    const p = PALETTES[id];
    const pairs: [string, string, string][] = [
      ["ink on ground", p.ink, p.ground],
      ["ink on sheet", p.ink, p.sheet],
      ["grey on ground", p.grey, p.ground],
      ["grey on sheet", p.grey, p.sheet],
      ["text on the mark", p.onMark, p.mark],
    ];
    for (const [what, fg, bg] of pairs) expect(contrast(fg, bg), `${id}: ${what}`).toBeGreaterThanOrEqual(4.5);
  });

  it.each(SHARE_PALETTES)("%s: bars and the mark stand out from what they sit on (3:1), and from each other", (id) => {
    const p = PALETTES[id];
    for (const bg of [p.ground, p.sheet]) {
      expect(contrast(p.bar, bg), `${id}: bar`).toBeGreaterThanOrEqual(3);
      expect(contrast(p.mark, bg), `${id}: mark`).toBeGreaterThanOrEqual(3);
    }
    expect(p.mark).not.toBe(p.bar);
  });
});
