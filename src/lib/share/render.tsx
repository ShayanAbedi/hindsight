import { ImageResponse } from "next/og";
import { SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { DEFAULT_LOOK } from "@/lib/look";
import { SHARE_LOOKS } from "./looks";

/** Draws one card at one size as a PNG response. Takes only the card, so nothing else can reach the pixels. */
export function renderShareImage(
  card: ShareCardDraft,
  size: ShareImageSize,
  init: { headers?: Record<string, string>; status?: number } = {},
): ImageResponse {
  const look = SHARE_LOOKS[card.look ?? DEFAULT_LOOK];
  return new ImageResponse(look.element(card, size), {
    ...SHARE_IMAGE_DIMENSIONS[size],
    fonts: look.fonts(),
    headers: init.headers,
    status: init.status,
  });
}
