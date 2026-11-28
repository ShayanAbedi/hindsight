import { Azeret_Mono, Syne } from "next/font/google";

/** Wide, idiosyncratic display face for headlines and numerals. */
export const display = Syne({ subsets: ["latin"], variable: "--v09-display" });
/** Survey-instrument mono for labels, readings and body. */
export const text = Azeret_Mono({ subsets: ["latin"], variable: "--v09-text" });
