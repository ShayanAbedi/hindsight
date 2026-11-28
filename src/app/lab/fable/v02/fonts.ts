import { B612_Mono, Barlow_Condensed } from "next/font/google";

/** Flap glyphs. */
export const display = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
/** Board labels and running text: the cockpit-display face. */
export const mono = B612_Mono({ subsets: ["latin"], weight: ["400", "700"], display: "swap" });
