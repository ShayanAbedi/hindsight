import { handleRecap } from "./_lib/handler";

/** A full pull can wait on rate limits and the roast's 4-second budget. */
export const maxDuration = 60;

/** GET -> RecapResponse. Each call may advance the build; the client polls with `retryAfterMs`. */
export async function GET() {
  return handleRecap({ rebuild: false });
}
