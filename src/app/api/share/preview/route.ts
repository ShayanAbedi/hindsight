import { getDemoSummary } from "@/lib/demo";
import { getLook } from "@/lib/look/server";
import { getSession } from "@/lib/session";
import { toShareCard } from "@/lib/share/project";
import { renderShareImage } from "@/lib/share/render";
import { summaryForSession } from "@/lib/share/server";
import { isShareDesign, isShareImageSize, isSharePalette } from "@/lib/share/urls";

const PERSONAS = ["trader", "holder"] as const;

function fail(status: number, message: string) {
  return new Response(message, { status, headers: { "cache-control": "no-store" } });
}

/**
 * Draws the card a person would share, before any public link exists: the
 * session's own summary, or a demo persona. Nothing is stored, so the share
 * panel can preview every design and palette and hand over the image file
 * freely.
 */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const size = query.get("size");
  if (!isShareImageSize(size)) return fail(400, "size must be story, square or og");
  const showDollars = query.get("dollars") === "1";
  const design = query.get("design") ?? undefined;
  const palette = query.get("palette") ?? undefined;
  if (design !== undefined && !isShareDesign(design)) return fail(400, "unknown design");
  if (palette !== undefined && !isSharePalette(palette)) return fail(400, "unknown palette");
  const look = await getLook();
  const options = { showDollars, look, design, palette };

  const demo = query.get("demo");
  if (demo !== null) {
    const persona = PERSONAS.find((p) => p === demo);
    if (!persona) return fail(400, "demo must be trader or holder");
    return renderShareImage(toShareCard(getDemoSummary(persona), options), size, {
      headers: { "cache-control": "public, max-age=3600" },
    });
  }

  const session = await getSession();
  if (!session) return fail(401, "Connect first to share your recap.");
  const summary = await summaryForSession(session.id);
  if (!summary) return fail(409, "Your recap is not ready yet.");

  return renderShareImage(toShareCard(summary, options), size, {
    headers: { "cache-control": "private, no-store" },
  });
}
