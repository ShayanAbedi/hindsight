import { IBM_Plex_Mono, Instrument_Serif, Inter_Tight } from "next/font/google";

/** Titles and numerals. One weight only, so the look turns off synthesised bold (see `tokens.css`). */
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-plate-display", display: "swap" });
/** Running text. */
const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-plate-sans", display: "swap" });
/** Entry numbers, labels and tickers. */
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-plate-mono", display: "swap" });

/** The `next/font` variable classes the Plate Index look needs on an ancestor. */
export const plateFontClass = `${display.variable} ${sans.variable} ${mono.variable}`;
