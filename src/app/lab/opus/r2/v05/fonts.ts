import { Bodoni_Moda, Instrument_Sans } from "next/font/google";

/** High-contrast didone for numerals and titles, lit against the dark wall. */
export const display = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--r2v05-display" });
/** Placards and labels. */
export const text = Instrument_Sans({ subsets: ["latin"], variable: "--r2v05-text" });
