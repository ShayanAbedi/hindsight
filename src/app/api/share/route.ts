import { z } from "zod";
import { SHARE_DESIGNS, SHARE_PALETTES, type ShareRequest } from "@/lib/contracts";
import { trackServer } from "@/lib/analytics/server";
import { getLook } from "@/lib/look/server";
import { getSession } from "@/lib/session";
import { getStore } from "@/lib/store";
import { toShareCard } from "@/lib/share/project";
import { shareResponse, summaryForSession } from "@/lib/share/server";
import { cleanShareName } from "@/lib/share/versus";

const ShareRequestSchema = z.object({
  showDollars: z.boolean(),
  design: z.enum(SHARE_DESIGNS).optional(),
  palette: z.enum(SHARE_PALETTES).optional(),
  name: z.string().max(200).optional(),
}) satisfies z.ZodType<ShareRequest>;

const NO_STORE = { "cache-control": "no-store" };

function error(status: number, message: string) {
  return Response.json({ error: message }, { status, headers: NO_STORE });
}

/**
 * This session's own Share Card, if it has made one: the share panel reads it
 * so a second visit starts from the design, palette and name already chosen.
 * 204 when there is none yet. Reading never creates a card.
 */
export async function GET() {
  const session = await getSession();
  if (!session) return error(401, "Connect first to share your recap.");
  const card = await getStore().getShareCardForSession(session.id);
  if (!card) return new Response(null, { status: 204, headers: NO_STORE });
  return Response.json(shareResponse(card), { headers: NO_STORE });
}

/**
 * Creates or updates this session's one Share Card: its content from the
 * stored summary, its design, palette and optional name from the request.
 * Demo mode never calls this: the share panel draws demo cards from the
 * preview route and creates no public link.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return error(401, "Connect first to share your recap.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error(400, "Expected a JSON body.");
  }
  const parsed = ShareRequestSchema.safeParse(body);
  if (!parsed.success) return error(400, "Expected { showDollars: boolean }, with an optional design, palette and name.");
  const name = parsed.data.name === undefined ? null : cleanShareName(parsed.data.name);
  if (name && !name.ok) return error(400, "A name can have letters, numbers, spaces, dots, dashes and underscores, up to 20 characters.");

  const summary = await summaryForSession(session.id);
  if (!summary) return error(409, "Your recap is not ready yet.");

  const store = getStore();
  const existing = await store.getShareCardForSession(session.id);
  // The design, palette and name are the person's choices: a request that leaves one out keeps what the card has.
  const card = await store.upsertShareCard(
    session.id,
    toShareCard(summary, {
      showDollars: parsed.data.showDollars,
      look: await getLook(),
      design: parsed.data.design ?? existing?.design,
      palette: parsed.data.palette ?? existing?.palette,
      name: name ? name.name : existing?.name,
    }),
  );

  // Counted once per person: toggling dollars later updates the same link.
  if (!existing) {
    await trackServer("shared", {
      mode: card.mode,
      archetype: card.archetype.id,
      showDollars: parsed.data.showDollars,
    });
  }

  return Response.json(shareResponse(card), { headers: NO_STORE });
}
