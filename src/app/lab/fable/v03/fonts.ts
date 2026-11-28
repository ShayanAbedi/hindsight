import { Hanken_Grotesk, Instrument_Serif } from "next/font/google";

/** Titles and numerals, as on a wall text. */
export const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
/** Placard text. */
export const text = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });
