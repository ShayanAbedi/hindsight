import type { RecapSummary, SlideId } from "@/lib/contracts";

export interface SlideProps {
  summary: RecapSummary;
  /** Demo mode: the finale carries a "sample data" label. */
  demo: boolean;
  /** Which slide this is. */
  slideId: SlideId;
}
