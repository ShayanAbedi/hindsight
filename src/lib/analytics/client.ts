"use client";

import type { EventProps, FunnelEvent } from "@/lib/contracts";

/** SEAM (owned by the growth area). Records a funnel event from the browser. */
export function track(event: FunnelEvent, props?: EventProps): void {
  void event;
  void props;
}
