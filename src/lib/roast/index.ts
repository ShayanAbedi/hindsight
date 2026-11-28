import type { RecapStats, Roast } from "@/lib/contracts";

/**
 * SEAM (owned by the growth area). Always resolves within `timeoutMs` and
 * never throws: on any failure it returns the archetype's template line.
 * The model sees counts, percentages, months, tickers and the archetype only.
 */
export async function generateRoast(stats: RecapStats, opts?: { timeoutMs?: number }): Promise<Roast> {
  void opts;
  return { text: `${stats.archetype.name}. The numbers speak for themselves.`, source: "template" };
}
