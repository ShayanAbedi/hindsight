import { Anton, Work_Sans } from "next/font/google";

/** Poster condensed for every headline and numeral. */
export const display = Anton({ weight: "400", subsets: ["latin"], variable: "--v05-display" });
/** Plain grotesque for sentences and labels. */
export const text = Work_Sans({ subsets: ["latin"], variable: "--v05-text" });
