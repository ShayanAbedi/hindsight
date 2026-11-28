import { IBM_Plex_Mono, Instrument_Serif, Inter_Tight } from "next/font/google";

/** Titles and numerals: the gallery's serif. */
export const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
/** Running text: the index's grotesk. */
export const text = Inter_Tight({ subsets: ["latin"], display: "swap" });
/** Entry numbers, labels and tickers. */
export const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap" });
