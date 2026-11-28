import { getStore } from "@/lib/store";
import { renderShareImage } from "@/lib/share/render";
import { isCardId } from "@/lib/share/server";
import { imageCacheControl, isShareImageSize } from "@/lib/share/urls";

/**
 * A stored Share Card as a PNG. Requests carrying the card's current version
 * (`v`) are cached for a year; the version changes on every update, so an
 * updated card gets a new URL rather than a stale image.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const query = new URL(request.url).searchParams;
  const size = query.get("size");
  if (!isShareImageSize(size)) {
    return new Response("size must be story, square or og", { status: 400, headers: { "cache-control": "no-store" } });
  }

  const card = isCardId(id) ? await getStore().getShareCard(id) : null;
  if (!card) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });

  return renderShareImage(card, size, {
    headers: { "cache-control": imageCacheControl(card, query.get("v")) },
  });
}
