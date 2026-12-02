import { getStore } from "@/lib/store";
import { renderVersusImage } from "@/lib/share/render";
import { isCardId } from "@/lib/share/server";
import { cardVersion, IMMUTABLE, REVALIDATE } from "@/lib/share/urls";

const gone = () => new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });

/**
 * Two stored Share Cards head to head, as the link-preview PNG. Cached for a
 * year when the request carries both cards' current versions.
 */
export async function GET(request: Request, { params }: { params: Promise<{ a: string; b: string }> }) {
  const { a, b } = await params;
  if (!isCardId(a) || !isCardId(b)) return gone();
  const store = getStore();
  const [cardA, cardB] = await Promise.all([store.getShareCard(a), store.getShareCard(b)]);
  if (!cardA || !cardB) return gone();

  const current = `${cardVersion(cardA)}.${cardVersion(cardB)}`;
  const requested = new URL(request.url).searchParams.get("v");
  return renderVersusImage(cardA, cardB, { headers: { "cache-control": requested === current ? IMMUTABLE : REVALIDATE } }) ?? gone();
}
