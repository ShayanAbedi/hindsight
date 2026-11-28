import { IBM_Plex_Mono, Inter_Tight } from "next/font/google";

/** Neo-grotesk for headlines, numerals and body. */
export const display = Inter_Tight({ subsets: ["latin"], variable: "--v02-display" });
/** Index numbers, labels and tickers. */
export const text = IBM_Plex_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--v02-text" });
