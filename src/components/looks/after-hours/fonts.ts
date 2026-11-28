import { Bodoni_Moda, Instrument_Sans } from "next/font/google";

/** High-contrast didone for numerals and titles. Its optical size is pinned in `tokens.css`. */
const display = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-ah-display" });
/** Placards, labels, body and tickers. */
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-ah-sans" });

/** The `next/font` variable classes this look needs on an ancestor. */
export const afterHoursFontClass = `${display.variable} ${sans.variable}`;
