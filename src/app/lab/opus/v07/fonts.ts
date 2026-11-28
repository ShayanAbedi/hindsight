import { Chakra_Petch, Share_Tech_Mono } from "next/font/google";

/** Squared technical sans for headlines, numerals and body. */
export const display = Chakra_Petch({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--v07-display" });
/** Drafting-lettering mono for annotations and dimensions. */
export const text = Share_Tech_Mono({ weight: "400", subsets: ["latin"], variable: "--v07-text" });
