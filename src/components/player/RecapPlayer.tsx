"use client";

import type { ReactNode } from "react";
import type { RecapSummary } from "@/lib/contracts";

export interface RecapPlayerProps {
  summary: RecapSummary;
  /** Demo mode: shows the "sample data" label on the finale. */
  demo?: boolean;
  /** Called once when the finale has been shown. */
  onFinish?: () => void;
  /** Rendered after the finale (share panel, send-to-a-friend, connect prompt). */
  endScreen?: ReactNode;
}

/** SEAM (owned by the player area). Placeholder until the stories player lands. */
export function RecapPlayer({ summary, endScreen }: RecapPlayerProps) {
  return (
    <div>
      <p>{summary.archetype.name}</p>
      <p>{summary.roast.text}</p>
      {endScreen}
    </div>
  );
}
