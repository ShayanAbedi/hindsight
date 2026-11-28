import type { RecapSummary } from "@/lib/contracts";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";

export type DemoPersona = "trader" | "holder";

/**
 * SEAM (owned by the stats area). Returns a synthetic person's summary for
 * demo mode. Placeholder: hand-written fixtures until the generated personas land.
 */
export function getDemoSummary(persona: DemoPersona): RecapSummary {
  return persona === "holder" ? SAMPLE_HOLDER : SAMPLE_TRADER;
}
