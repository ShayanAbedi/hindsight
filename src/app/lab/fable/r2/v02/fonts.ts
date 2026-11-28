import { Newsreader } from "next/font/google";

/** One serif for everything: light for numerals and titles, italic for asides, spaced capitals for labels. */
export const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], display: "swap" });
