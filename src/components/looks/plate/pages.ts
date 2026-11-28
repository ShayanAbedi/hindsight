import type { LookPages } from "../types";
import { PlateLanding } from "./Landing";

/** The Plate Index look's own pages. Everything else is the default page, restyled by this look's tokens. */
export const platePages: LookPages = { Landing: PlateLanding };
