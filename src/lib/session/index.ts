import type { Session } from "@/lib/contracts";

/**
 * SEAM (owned by the data area). Returns the signed-in session, or null.
 * Placeholder: a fixed session in development so other areas can build
 * against it; the data area replaces this with the encrypted cookie.
 */
export async function getSession(): Promise<Session | null> {
  return process.env.NODE_ENV === "production" ? null : { id: "dev-session" };
}
