import type { ReactElement } from "react";
import type { ShareCardDraft, ShareImageSize } from "@/lib/contracts";
import type { LookId } from "@/lib/look";
import { afterHoursShare } from "./after-hours";
import { plateShare } from "./plate";

/** A font face in the shape the image renderer takes. */
export interface ShareFont {
  name: string;
  weight: 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
  style: "normal" | "italic";
  data: ArrayBuffer;
}

/** A look's share images: one element per size, and the fonts it is drawn with. */
export interface ShareLook {
  element: (card: ShareCardDraft, size: ShareImageSize) => ReactElement;
  fonts: () => ShareFont[];
}

/** Each look's share images. A look without any is drawn with the Trading Floor card in `../render`. */
export const SHARE_LOOKS: Partial<Record<LookId, ShareLook>> = {
  plate: plateShare,
  "after-hours": afterHoursShare,
};
