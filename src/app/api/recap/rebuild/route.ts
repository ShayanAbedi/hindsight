import { handleRecap } from "../_lib/handler";

export const maxDuration = 60;

/** POST -> RecapResponse. Discards the build state and builds again; the new summary replaces the stored one. */
export async function POST() {
  return handleRecap({ rebuild: true });
}
