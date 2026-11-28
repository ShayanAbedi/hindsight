import type { RecapSummary, SlideId } from "@/lib/contracts";
import type { Piece } from "@/lib/piece";
import type { Accent } from "@/lib/theme";

export interface SlideProps {
  summary: RecapSummary;
  /** Demo mode: the finale carries a "sample data" label. */
  demo: boolean;
  /** The one loud colour this slide uses. */
  accent: Accent;
  /** Which slide this is. */
  slideId: SlideId;
  /** The person's piece, the same object on every slide. */
  piece: Piece;
  /** How many of the piece's tiles are in place once this slide has played. */
  tilesRevealed: number;
}
