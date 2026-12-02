import { ImageResponse } from "next/og";
import { SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { DEFAULT_LOOK } from "@/lib/look";
import { SHARE_LOOKS } from "./looks";
import { plateFonts } from "./looks/plate/fonts";
import { versusElement, versusLayout } from "./looks/plate/versus";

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

/** Draws two cards head to head at the link-preview size, or null when they cannot be compared. */
export function renderVersusImage(
  a: Pick<ShareCardDraft, "card" | "name" | "archetype">,
  b: Pick<ShareCardDraft, "card" | "name" | "archetype">,
  init: { headers?: Record<string, string> } = {},
): ImageResponse | null {
  const layout = versusLayout(a, b);
  if (!layout) return null;
  return new ImageResponse(versusElement(layout), { ...SHARE_IMAGE_DIMENSIONS.og, fonts: plateFonts(), headers: init.headers });
}
