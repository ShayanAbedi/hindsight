import type { RecapResponse, RecapSummary } from "@/lib/contracts";

const DEFAULT_RETRY_MS = 5000;
const MIN_RETRY_MS = 1000;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** Enough of a summary for the player to render without crashing. */
function looksLikeSummary(v: unknown): v is RecapSummary {
  return (
    isObject(v) &&
    Array.isArray(v.slides) &&
    isObject(v.coverage) &&
    isObject(v.archetype) &&
    isObject(v.roast) &&
    isObject(v.opener) &&
    isObject(v.notices)
  );
}

/**
 * Reads a `/api/recap` body. Returns null when it is not a RecapResponse,
 * so the page can show its own error instead of rendering garbage.
 */
export function parseRecapResponse(body: unknown, status: number): RecapResponse | null {
  if (!isObject(body) || typeof body.state !== "string") {
    return status === 401 ? { state: "unauthenticated" } : null;
  }
  switch (body.state) {
    case "unauthenticated":
      return { state: "unauthenticated" };
    case "no-accounts":
      return { state: "no-accounts", paperOnly: body.paperOnly === true };
    case "building":
      return {
        state: "building",
        summary: looksLikeSummary(body.summary) ? body.summary : null,
        retryAfterMs: typeof body.retryAfterMs === "number" ? body.retryAfterMs : DEFAULT_RETRY_MS,
      };
    case "ready":
      return looksLikeSummary(body.summary) ? { state: "ready", summary: body.summary } : null;
    case "error":
      return { state: "error", message: typeof body.message === "string" ? body.message : "Something went wrong." };
    default:
      return null;
  }
}

/** ms until the next poll, or null when the response is final for now. */
export function pollDelay(response: RecapResponse): number | null {
  return response.state === "building" ? Math.max(MIN_RETRY_MS, response.retryAfterMs) : null;
}
