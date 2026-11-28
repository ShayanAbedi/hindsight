import { Geist, Geist_Mono } from "next/font/google";

/** Text and numerals. The weight range does the work colour does elsewhere: 200 for figures, 700 for the one that matters. */
export const sans = Geist({ subsets: ["latin"], display: "swap" });
/** Table labels and tickers. */
export const mono = Geist_Mono({ subsets: ["latin"], display: "swap" });
