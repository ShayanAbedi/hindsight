import { Press_Start_2P, VT323 } from "next/font/google";

/** Pixel display face for headings, numerals and buttons. */
export const display = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--v06-display" });
/** Terminal pixel face for sentences, set large. */
export const text = VT323({ weight: "400", subsets: ["latin"], variable: "--v06-text" });
