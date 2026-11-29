import { DEFAULT_LOOK, type LookId } from "./index";

/** The look to draw. One look exists today, so this is a constant; a dark version would be chosen here. */
export async function getLook(): Promise<LookId> {
  return DEFAULT_LOOK;
}
