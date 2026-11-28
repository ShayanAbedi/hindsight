import { Geist, Geist_Mono } from "next/font/google";

/** Report sans for headings, figures and body. */
export const display = Geist({ subsets: ["latin"], variable: "--r2v02-display" });
/** Tabular mono for tables, footnotes and page furniture. */
export const text = Geist_Mono({ subsets: ["latin"], variable: "--r2v02-text" });
