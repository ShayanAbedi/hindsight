"use client";

import type { RecapSummary } from "@/lib/contracts";

export interface SharePanelProps {
  summary: RecapSummary;
  /** Demo mode: buttons work for screen recording but no public link is created. */
  demo?: boolean;
}

/** SEAM (owned by the share area). Placeholder until sharing lands. */
export function SharePanel({ summary }: SharePanelProps) {
  return <p>Share {summary.archetype.name}</p>;
}
