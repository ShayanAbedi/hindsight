import { Inter_Tight, Instrument_Serif } from "next/font/google";

/** Numerals, titles and captions: the catalogue's serif voice. */
export const display = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--r2v01-display" });
/** Labels, tables and body: the grid's grotesk voice. */
export const text = Inter_Tight({ subsets: ["latin"], variable: "--r2v01-text" });
