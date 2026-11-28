import { Bricolage_Grotesque, Martian_Mono } from "next/font/google";

/** Card names, numerals and card text. */
export const display = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz", "wdth"], display: "swap" });
/** Collector numbers, type lines and small labels. */
export const mono = Martian_Mono({ subsets: ["latin"], display: "swap" });
