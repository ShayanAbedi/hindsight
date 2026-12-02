export type InAppApp = "instagram" | "tiktok" | "facebook";
export type MobileOs = "ios" | "android" | "other";

export interface BrowserContext {
  /** The social app whose built-in browser this is, or null for a real browser. */
  app: InAppApp | null;
  os: MobileOs;
}

const INSTAGRAM = /\bInstagram\b/i;
// TikTok's webview identifies as musical_ly / trill (older builds), Bytedance or TikTok.
const TIKTOK = /\b(musical_ly|trill|Bytedance(Webview)?|TikTok|ttwebview)\b/i;
// FBAN/FBAV (iOS), FB_IAB/FB4A (Android), FBIOS; Messenger uses the same markers.
const FACEBOOK = /\b(FBAN|FBAV|FB_IAB|FB4A|FBIOS)\b|\[FB/;

/** Which in-app browser (if any) a user agent belongs to. Instagram is checked first because it also embeds Facebook markers. */
export function detectInAppBrowser(userAgent: string | null | undefined): BrowserContext {
  const ua = userAgent ?? "";
  const os: MobileOs = /\b(iPhone|iPad|iPod)\b/.test(ua)
    ? "ios"
    : /\bAndroid\b/.test(ua)
      ? "android"
      : "other";
  let app: InAppApp | null = null;
  if (INSTAGRAM.test(ua)) app = "instagram";
  else if (TIKTOK.test(ua)) app = "tiktok";
  else if (FACEBOOK.test(ua)) app = "facebook";
  return { app, os };
}

export const APP_LABEL: Record<InAppApp, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
};

/**
 * An Android intent URL that asks the system to open `url` in Chrome, falling
 * back to the plain URL if Chrome is missing.
 */
export function androidIntentUrl(url: string): string {
  const parsed = new URL(url);
  const scheme = parsed.protocol.replace(":", "");
  const rest = `${parsed.host}${parsed.pathname}${parsed.search}`;
  return `intent://${rest}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
}

/** A public Share Card id, as carried through the in-app browser step. */
const CARD_ID = /^[A-Za-z0-9_-]{6,64}$/;

/** The `/open` step URL, carrying the channel and, for someone taking up a challenge, the challenger's card id. */
export function openStepHref(ref: string | null, vs: string | null = null): string {
  const params = new URLSearchParams();
  if (ref) params.set("ref", ref);
  if (vs && CARD_ID.test(vs)) params.set("vs", vs);
  const query = params.toString();
  return query ? `/open?${query}` : "/open";
}

/**
 * Where the person lands in their real browser: the landing page with their
 * channel, scrolled to connect. Cookies do not follow them out of an in-app
 * browser, so someone taking up a challenge lands back on the challenge page,
 * where pressing connect remembers the challenger again.
 */
export function handoffUrl(origin: string, ref: string | null, vs: string | null = null): string {
  const challenged = vs !== null && CARD_ID.test(vs);
  const url = new URL(challenged ? `/vs/${vs}` : "/", origin);
  if (ref) url.searchParams.set("ref", ref);
  url.searchParams.set("from", "inapp");
  if (!challenged) url.hash = "connect";
  return url.toString();
}
