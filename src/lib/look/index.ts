/**
 * A Look is the app's visual identity. There is one, Plate Index. The look
 * still has an id and its own tokens (`data-look` on <html>) so that a dark
 * version can be added beside it later without touching the components.
 */
export const LOOK_IDS = ["plate"] as const;
export type LookId = (typeof LOOK_IDS)[number];

export const DEFAULT_LOOK: LookId = "plate";

/** The look's ground colour, for the browser chrome. Mirrors `--ink` in the look's tokens. */
export const LOOK_GROUND: Record<LookId, string> = {
  plate: "#f5f4f0",
};

export function parseLook(value: string | null | undefined): LookId {
  return (LOOK_IDS as readonly string[]).includes(value ?? "") ? (value as LookId) : DEFAULT_LOOK;
}
