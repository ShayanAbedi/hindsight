import type { LookId } from "@/lib/look";
import { afterHoursPages } from "./after-hours/pages";
import { platePages } from "./plate/pages";
import type { LookPages } from "./types";

export const LOOK_PAGES: Record<LookId, LookPages> = {
  floor: {},
  plate: platePages,
  "after-hours": afterHoursPages,
};
