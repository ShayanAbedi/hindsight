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

/** The `/open` step URL, carrying the channel. */
export function openStepHref(ref: string | null): string {
  return ref ? `/open?ref=${encodeURIComponent(ref)}` : "/open";
}

/** Where the person lands in their real browser: the landing page with their channel, scrolled to connect. */
export function handoffUrl(origin: string, ref: string | null): string {
  const url = new URL("/", origin);
  if (ref) url.searchParams.set("ref", ref);
  url.searchParams.set("from", "inapp");
  url.hash = "connect";
  return url.toString();
}
