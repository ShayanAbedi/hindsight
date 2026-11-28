import type { LookId } from "@/lib/look";
import { afterHoursPlayer } from "./after-hours/player";
import { platePlayer } from "./plate/player";
import type { LookPlayer } from "./types";

/** Each look's slides and chrome. `null` is the Trading Floor look, which is the player's own default. */
export const LOOK_PLAYERS: Record<LookId, LookPlayer | null> = {
  floor: null,
  plate: platePlayer,
  "after-hours": afterHoursPlayer,
};
