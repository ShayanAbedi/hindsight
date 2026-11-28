import { Cormorant_Garamond, DM_Mono } from "next/font/google";

/** Numerals, headlines and running text. */
export const display = Cormorant_Garamond({ subsets: ["latin"], style: ["normal", "italic"], display: "swap" });
/** Labels and tickers. */
export const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap" });
