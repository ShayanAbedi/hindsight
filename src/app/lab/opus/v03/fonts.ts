import { DM_Mono, Fraunces } from "next/font/google";

/** Soft old-style serif at light weights for headlines, numerals and body. */
export const display = Fraunces({ subsets: ["latin"], axes: ["SOFT", "opsz"], style: ["normal", "italic"], variable: "--v03-display" });
/** Quiet mono for labels, dates and tickers. */
export const text = DM_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--v03-text" });
