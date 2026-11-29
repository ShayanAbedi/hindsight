import type { LookId } from "@/lib/look";
import { platePages } from "./plate/pages";
import type { LookPages } from "./types";

export const LOOK_PAGES: Record<LookId, LookPages> = {
  plate: platePages,
};
