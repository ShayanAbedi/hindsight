import { Libre_Franklin, Playfair_Display } from "next/font/google";

/** High-contrast headline serif, like a broadsheet front page. */
export const display = Playfair_Display({ subsets: ["latin"], style: ["normal", "italic"], variable: "--v08-display" });
/** Newspaper gothic for body copy, datelines and labels. */
export const text = Libre_Franklin({ subsets: ["latin"], variable: "--v08-text" });
