import { Newsreader, Public_Sans } from "next/font/google";

/** Wall text: a reading serif with optical sizes, set large and light. */
export const display = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--r2v03-display" });
/** Labels and placards: a plain public-information sans. */
export const text = Public_Sans({ subsets: ["latin"], variable: "--r2v03-text" });
