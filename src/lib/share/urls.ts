import { ROUTES, SHARE_DESIGNS, SHARE_IMAGE_DIMENSIONS, SHARE_PALETTES, type ShareCard, type ShareDesign, type ShareImageSize, type SharePalette } from "@/lib/contracts";
import { APP } from "@/lib/config";
import type { DemoPersona } from "@/lib/demo";

export type { DemoPersona };

/** Bump when the drawing changes, so cached images of unchanged cards are redrawn. */
export const RENDER_VERSION = 2;

/** Changes whenever the card's content or the drawing changes. */
export function cardVersion(card: Pick<ShareCard, "updatedAt">): string {
  return `${RENDER_VERSION}-${Date.parse(card.updatedAt).toString(36)}`;
}

/** The card's image at one size, keyed by version so an updated card is never served stale. */
export function shareImageUrl(card: Pick<ShareCard, "id" | "updatedAt">, size: ShareImageSize): string {
  return `${ROUTES.api.shareImage(card.id, size)}&v=${cardVersion(card)}`;
}

/** Path of the image route that draws a card the person has not shared yet. Not public. */
export const PREVIEW_PATH = "/api/share/preview";

export function previewImageUrl(options: { size: ShareImageSize; showDollars: boolean; demo?: DemoPersona; design?: ShareDesign; palette?: SharePalette }): string {
  const params = new URLSearchParams({ size: options.size, dollars: options.showDollars ? "1" : "0" });
  if (options.demo) params.set("demo", options.demo);
  if (options.design) params.set("design", options.design);
  if (options.palette) params.set("palette", options.palette);
  return `${PREVIEW_PATH}?${params}`;
}

export function absoluteUrl(path: string): string {
  return `${APP.url}${path}`;
}

export const IMMUTABLE = "public, max-age=31536000, immutable";
/** Unversioned or outdated requests: short, so a crawler that dropped the query still sees updates. */
export const REVALIDATE = "public, max-age=300, s-maxage=300, stale-while-revalidate=60";

export function imageCacheControl(card: Pick<ShareCard, "updatedAt">, requestedVersion: string | null): string {
  return requestedVersion === cardVersion(card) ? IMMUTABLE : REVALIDATE;
}

export function isShareImageSize(value: unknown): value is ShareImageSize {
  return typeof value === "string" && Object.hasOwn(SHARE_IMAGE_DIMENSIONS, value);
}

export function isShareDesign(value: unknown): value is ShareDesign {
  return typeof value === "string" && (SHARE_DESIGNS as readonly string[]).includes(value);
}

export function isSharePalette(value: unknown): value is SharePalette {
  return typeof value === "string" && (SHARE_PALETTES as readonly string[]).includes(value);
}

/** The head-to-head link-preview image for two cards, keyed by both versions. */
export function vsImageUrl(a: Pick<ShareCard, "id" | "updatedAt">, b: Pick<ShareCard, "id" | "updatedAt">): string {
  return `${ROUTES.vsImage(a.id, b.id)}?v=${cardVersion(a)}.${cardVersion(b)}`;
}
