import { describe, expect, it } from "vitest";
import type { ShareCard } from "@/lib/contracts";
import { SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import { toShareCard } from "./project";
import {
  IMMUTABLE,
  REVALIDATE,
  cardVersion,
  imageCacheControl,
  isShareImageSize,
  previewImageUrl,
  shareImageUrl,
} from "./urls";

const card: ShareCard = {
  ...toShareCard(SAMPLE_TRADER, { showDollars: false }),
  id: "abc123def456",
  createdAt: "2026-12-02T15:00:00.000Z",
  updatedAt: "2026-12-02T15:00:00.000Z",
};

describe("share image URLs", () => {
  it("keys the image URL on the card's last update", () => {
    const url = shareImageUrl(card, "og");
    expect(url).toMatch(/^\/api\/share\/abc123def456\/image\?size=og&v=[\w-]+$/);
    const updated = { ...card, updatedAt: "2026-12-02T15:00:01.000Z" };
    expect(shareImageUrl(updated, "og")).not.toBe(url);
  });

  it("caches the current version for a year and anything else briefly", () => {
    expect(imageCacheControl(card, cardVersion(card))).toBe(IMMUTABLE);
    expect(imageCacheControl(card, "stale")).toBe(REVALIDATE);
    expect(imageCacheControl(card, null)).toBe(REVALIDATE);
  });

  it("builds preview URLs for a session or a demo persona", () => {
    expect(previewImageUrl({ size: "story", showDollars: false })).toBe("/api/share/preview?size=story&dollars=0");
    expect(previewImageUrl({ size: "square", showDollars: true, demo: "holder" })).toBe(
      "/api/share/preview?size=square&dollars=1&demo=holder",
    );
  });

  it("accepts only the three sizes", () => {
    expect(isShareImageSize("story")).toBe(true);
    expect(isShareImageSize("og")).toBe(true);
    expect(isShareImageSize("banner")).toBe(false);
    expect(isShareImageSize(null)).toBe(false);
  });
});
