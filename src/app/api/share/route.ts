import { z } from "zod";
import type { ShareRequest } from "@/lib/contracts";
import { trackServer } from "@/lib/analytics/server";
import { getLook } from "@/lib/look/server";
import { getSession } from "@/lib/session";
import { getStore } from "@/lib/store";
import { toShareCard } from "@/lib/share/project";
import { shareResponse, summaryForSession } from "@/lib/share/server";

const ShareRequestSchema = z.object({ showDollars: z.boolean() }) satisfies z.ZodType<ShareRequest>;

const NO_STORE = { "cache-control": "no-store" };

function error(status: number, message: string) {
  return Response.json({ error: message }, { status, headers: NO_STORE });
}

/**
 * Creates or updates this session's one Share Card. Demo mode never calls
 * this: the share panel draws demo cards from the preview route and creates
 * no public link.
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
  if (!parsed.success) return error(400, "Expected { showDollars: boolean }.");

  const summary = await summaryForSession(session.id);
  if (!summary) return error(409, "Your recap is not ready yet.");

  const store = getStore();
  const existing = await store.getShareCardForSession(session.id);
  const card = await store.upsertShareCard(session.id, toShareCard(summary, { ...parsed.data, look: await getLook() }));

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
