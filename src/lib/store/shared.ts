import { SESSION_TTL_SECONDS } from "@/lib/contracts";

/** A Recap Summary is kept for the life of the session that built it: 7 days. */
export const SUMMARY_TTL_MS = SESSION_TTL_SECONDS * 1000;

/** 12 lowercase hex characters: short enough for a link, 48 random bits. */
export function newShareCardId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}
