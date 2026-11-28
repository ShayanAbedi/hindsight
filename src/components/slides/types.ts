import type { RecapSummary } from "@/lib/contracts";
import type { Accent } from "@/lib/theme";

export interface SlideProps {
  summary: RecapSummary;
  /** Demo mode: the finale carries a "sample data" label. */
  demo: boolean;
  /** The one loud colour this slide uses. */
  accent: Accent;
}
