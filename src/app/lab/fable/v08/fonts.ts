import { Courier_Prime, Fraunces } from "next/font/google";

/** Plate titles, numerals and Latin names. */
export const display = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["SOFT", "opsz"], display: "swap" });
/** Typed field notes. */
export const typed = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap" });
