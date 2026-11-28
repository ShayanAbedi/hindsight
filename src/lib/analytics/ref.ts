import { COOKIES } from "@/lib/contracts";

/** Channel used when a visit carries no `?ref=`. */
export const DIRECT_REF = "direct";

/**
 * Cleans a `?ref=` value into a channel label: lowercase letters, digits,
 * `-` and `_`, at most 32 characters. Anything else is dropped so a ref can
 * never carry personal data or break a cookie.
 */
export function normalizeRef(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 32);
  return cleaned.length > 0 ? cleaned : null;
}

/** Reads one cookie from a `document.cookie`-style header string. */
export function readCookie(header: string, name: string): string | null {
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) {
      const value = part.slice(index + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

/** The `ref` cookie as a session cookie (no expiry), set on the first visit only. */
export function refCookie(ref: string, secure: boolean): string {
  return `${COOKIES.ref}=${encodeURIComponent(ref)}; Path=/; SameSite=Lax${secure ? "; Secure" : ""}`;
}
