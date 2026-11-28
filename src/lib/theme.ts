/**
 * Visual identity tokens, shared by the player, the landing page and the
 * share images (which cannot read CSS variables). Trading-floor look: dark
 * ground, one loud accent per slide, very large numerals, tickers in mono.
 * The player area may tune values; keep the names.
 */
export const THEME = {
  color: {
    ink: "#0B0D0F",
    panel: "#15191D",
    line: "#2A3036",
    paper: "#F4F1EA",
    muted: "#8A939C",
    /** Accents: one per slide. */
    green: "#19E68C",
    red: "#FF4D4D",
    amber: "#FFB020",
    blue: "#3D7BFF",
    violet: "#B28CFF",
  },
  font: {
    /** Large numerals and headlines. */
    display: "Archivo",
    /** Tickers, dates and small data. */
    mono: "JetBrains Mono",
  },
} as const;

export type Accent = "green" | "red" | "amber" | "blue" | "violet";
