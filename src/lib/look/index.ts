/**
 * A Look is one complete visual identity for the app. While the owner is
 * choosing, the app carries several and a cookie says which one a browser sees.
 */
export const LOOK_IDS = ["floor", "plate", "after-hours"] as const;
export type LookId = (typeof LOOK_IDS)[number];

export const DEFAULT_LOOK: LookId = "floor";
export const LOOK_COOKIE = "pr_look";

export const LOOK_NAMES: Record<LookId, string> = {
  floor: "Trading Floor",
  plate: "Plate Index",
  "after-hours": "After Hours",
};

/** Each look's ground colour, for the browser chrome and the first paint. Mirrors `--ink` in the look's tokens. */
export const LOOK_GROUND: Record<LookId, string> = {
  floor: "#0b0d0f",
  plate: "#f5f4f0",
  "after-hours": "#1b1b19",
};

export function parseLook(value: string | null | undefined): LookId {
  return (LOOK_IDS as readonly string[]).includes(value ?? "") ? (value as LookId) : DEFAULT_LOOK;
}
