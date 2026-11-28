import type { RecapInput, RecapStats } from "@/lib/contracts";

/**
 * SEAM (owned by the stats area). Pure and synchronous: the same input always
 * gives the same output. Picks the slides that apply and the archetype.
 */
export function computeRecap(input: RecapInput): RecapStats {
  void input;
  throw new Error("computeRecap is not implemented yet (stats area)");
}
