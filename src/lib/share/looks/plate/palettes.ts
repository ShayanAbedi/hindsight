import type { SharePalette } from "@/lib/contracts";

/**
 * The colours a share image is drawn in. Every design reads the same roles,
 * so any design works in any palette. Solid colours only: the renderer has no
 * opacity we can rely on for text.
 */
export interface Palette {
  /** The page. */
  ground: string;
  /** A card or tile laid on the page. */
  sheet: string;
  /** Text and heavy rules. */
  ink: string;
  /** Labels and secondary text. Reads at 4.5:1 or better on the ground and the sheet. */
  grey: string;
  /** Hairlines between rows. */
  hair: string;
  /** The six-column grid behind everything, barely there. */
  grid: string;
  /** A score bar. */
  bar: string;
  /** The one accent: the card's best line. */
  mark: string;
  /** Text set on the accent. */
  onMark: string;
}

export const PALETTES: Record<SharePalette, Palette> = {
  /** The look as it is on screen: cream paper, ink, the blue mark. */
  paper: { ground: "#F5F4F0", sheet: "#FBFAF7", ink: "#161616", grey: "#66645F", hair: "#D8D5CD", grid: "#E8E7E2", bar: "#161616", mark: "#1F3BDB", onMark: "#F5F4F0" },
  /** The same plate printed dark. */
  ink: { ground: "#141413", sheet: "#1D1D1B", ink: "#F5F4F0", grey: "#A8A59D", hair: "#3A3935", grid: "#1E1E1C", bar: "#F5F4F0", mark: "#7C90FF", onMark: "#141413" },
  /** The mark's blue as the ground. */
  blue: { ground: "#1F3BDB", sheet: "#1A32BF", ink: "#F5F4F0", grey: "#CBD2F7", hair: "#5269E8", grid: "#2A45DE", bar: "#9AA9F6", mark: "#F5F4F0", onMark: "#1F3BDB" },
  /** Bottle green with an ochre mark. */
  moss: { ground: "#22392C", sheet: "#2A4435", ink: "#F1EFE6", grey: "#B4C2B1", hair: "#46604F", grid: "#283F31", bar: "#9FB2A0", mark: "#F0C356", onMark: "#22392C" },
  /** Ochre paper, ink, the blue mark. */
  ochre: { ground: "#DDAE4A", sheet: "#E7BE63", ink: "#161616", grey: "#473A14", hair: "#B58B2B", grid: "#D5A640", bar: "#161616", mark: "#1F3BDB", onMark: "#F5F4F0" },
};

/** Relative luminance of a `#RRGGBB` colour (WCAG 2). */
export function luminance(hex: string): number {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

/** WCAG contrast ratio between two `#RRGGBB` colours, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
