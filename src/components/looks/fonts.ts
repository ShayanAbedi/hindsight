import type { LookId } from "@/lib/look";
import { afterHoursFontClass } from "./after-hours/fonts";
import { plateFontClass } from "./plate/fonts";

export const LOOK_FONT_CLASS: Record<LookId, string> = {
  floor: "",
  plate: plateFontClass,
  "after-hours": afterHoursFontClass,
};
