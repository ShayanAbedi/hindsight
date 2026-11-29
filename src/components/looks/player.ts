import type { LookId } from "@/lib/look";
import { platePlayer } from "./plate/player";
import type { LookPlayer } from "./types";

/** Each look's slides and chrome. */
export const LOOK_PLAYERS: Record<LookId, LookPlayer | null> = {
  plate: platePlayer,
};
