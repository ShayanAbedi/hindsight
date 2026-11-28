import { Courier_Prime, Rubik_Mono_One } from "next/font/google";

/** Headline and numerals: a wide, heavy monospace like a till's header print. */
export const display = Rubik_Mono_One({ weight: "400", subsets: ["latin"], variable: "--v01-display" });
/** Everything else: typewriter mono, like thermal receipt text. */
export const text = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"], variable: "--v01-text" });
