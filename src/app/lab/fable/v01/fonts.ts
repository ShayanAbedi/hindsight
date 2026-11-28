import { Bodoni_Moda, Libre_Franklin, Newsreader } from "next/font/google";

/** Headlines and numerals. */
export const display = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], display: "swap" });
/** Running text. */
export const text = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], display: "swap" });
/** Folios, kickers and table labels. */
export const label = Libre_Franklin({ subsets: ["latin"], display: "swap" });
