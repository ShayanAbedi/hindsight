import type { EventProps, FunnelEvent } from "@/lib/contracts";

/**
 * SEAM (owned by the growth area). Records a funnel event from the server,
 * attaching the session's `ref`. Never throws and never blocks a response on failure.
 */
export async function trackServer(event: FunnelEvent, props?: EventProps): Promise<void> {
  void event;
  void props;
}
