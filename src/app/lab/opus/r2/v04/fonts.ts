import { Schibsted_Grotesk } from "next/font/google";

/** One grotesk family for everything: regular for numerals, medium and semibold for text. */
export const display = Schibsted_Grotesk({ subsets: ["latin"], style: ["normal", "italic"], variable: "--r2v04-display" });
/** The same family, exported under the shared name so the page wiring stays identical across versions. */
export const text = display;
