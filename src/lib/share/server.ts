import type { RecapSummary, ShareCard, ShareResponse } from "@/lib/contracts";
import { ROUTES } from "@/lib/contracts";
import { SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import { getStore } from "@/lib/store";
import { absoluteUrl } from "./urls";

/**
 * The session's stored Recap Summary. Outside production, a session with no
 * summary gets the sample trader, so sharing can be built and tried before the
 * data area stores real ones.
 */
export async function summaryForSession(sessionId: string): Promise<RecapSummary | null> {
  const summary = await getStore().getSummary(sessionId);
  if (summary) return summary;
  return process.env.NODE_ENV === "production" ? null : SAMPLE_TRADER;
}

export function shareResponse(card: ShareCard): ShareResponse {
  return { card, url: absoluteUrl(ROUTES.share(card.id)) };
}

/** Card ids are short url-safe strings; anything else is not looked up. */
export function isCardId(id: string): boolean {
  return /^[A-Za-z0-9_-]{6,64}$/.test(id);
}
