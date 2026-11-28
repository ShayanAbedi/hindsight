import { Bricolage_Grotesque, Space_Mono } from "next/font/google";

/** Chunky grotesque, squeezed condensed for poster headlines and numerals. */
export const display = Bricolage_Grotesque({ subsets: ["latin"], axes: ["wdth", "opsz"], variable: "--v04-display" });
/** Typewriter mono for labels, tickers and small print. */
export const text = Space_Mono({ weight: ["400", "700"], subsets: ["latin"], variable: "--v04-text" });
