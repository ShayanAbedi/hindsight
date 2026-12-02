import { COOKIES, SESSION_TTL_SECONDS } from "@/lib/contracts";

/**
 * The challenge cookie: the public id of the Share Card this browser was
 * challenged by. Set when the connect button on a challenge page is pressed,
 * read by the end panel after the recap, then cleared. It holds nothing
 * private, so the page's own script may read it.
 */

const CARD_ID = /^[A-Za-z0-9_-]{6,64}$/;

export function vsCookie(cardId: string, secure: boolean): string {
  return `${COOKIES.vs}=${cardId}; Path=/; Max-Age=${SESSION_TTL_SECONDS}; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function clearVsCookie(): string {
  return `${COOKIES.vs}=; Path=/; Max-Age=0; SameSite=Lax`;
}

/** The challenger's card id from a `document.cookie` string, or null. */
export function readVsCookie(cookies: string): string | null {
  for (const part of cookies.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name !== COOKIES.vs) continue;
    const value = rest.join("=");
    return CARD_ID.test(value) ? value : null;
  }
  return null;
}

/** Remembers the challenger in this browser. */
export function rememberChallenger(cardId: string): void {
  if (!CARD_ID.test(cardId)) return;
  document.cookie = vsCookie(cardId, window.location.protocol === "https:");
}

export function forgetChallenger(): void {
  document.cookie = clearVsCookie();
}
