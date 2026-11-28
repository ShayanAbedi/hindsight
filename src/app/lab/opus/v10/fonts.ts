import { DM_Serif_Display, Jost } from "next/font/google";

/** Engraved-looking high-contrast serif for headlines and numerals. */
export const display = DM_Serif_Display({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--v10-display" });
/** Geometric sans with a 1920s feel, for body and tracked capitals. */
export const text = Jost({ subsets: ["latin"], variable: "--v10-text" });
