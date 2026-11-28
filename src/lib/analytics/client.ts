"use client";

import type { PostHog } from "posthog-js";
import { COOKIES, type EventProps, type FunnelEvent } from "@/lib/contracts";
import { DIRECT_REF, normalizeRef, readCookie, refCookie } from "./ref";

/** Inlined at build time. Without it every call here is a silent no-op and posthog-js is never downloaded. */
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "";
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

let loading: Promise<PostHog | null> | null = null;

/**
 * Loads and starts PostHog once, in cookieless mode with session recording,
 * autocapture, surveys and flags all off. Resolves to null without a key or
 * on any failure. The project must have cookieless mode enabled in its
 * PostHog settings, or PostHog drops these events.
 */
export function loadAnalytics(): Promise<PostHog | null> {
  if (!POSTHOG_KEY || typeof window === "undefined") return Promise.resolve(null);
  loading ??= import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(POSTHOG_KEY, {
        api_host: POSTHOG_HOST,
        cookieless_mode: "always",
        persistence: "memory",
        disable_session_recording: true,
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: false,
        capture_heatmaps: false,
        capture_dead_clicks: false,
        capture_exceptions: false,
        capture_performance: false,
        rageclick: false,
        disable_surveys: true,
        disable_web_experiments: true,
        disable_external_dependency_loading: true,
        advanced_disable_flags: true,
      });
      return posthog;
    })
    .catch(() => null);
  return loading;
}

/** The session's channel: the `ref` cookie, else the current URL's `?ref=`, else "direct". */
export function currentRef(): string {
  try {
    const fromCookie = normalizeRef(readCookie(document.cookie, COOKIES.ref));
    if (fromCookie) return fromCookie;
    return normalizeRef(new URLSearchParams(window.location.search).get("ref")) ?? DIRECT_REF;
  } catch {
    return DIRECT_REF;
  }
}

/**
 * Keeps `?ref=` from the first visit in a session cookie. A later `?ref=` in
 * the same session does not replace it. Returns the session's channel.
 */
export function captureRef(): string {
  try {
    const existing = normalizeRef(readCookie(document.cookie, COOKIES.ref));
    if (existing) return existing;
    const fromUrl = normalizeRef(new URLSearchParams(window.location.search).get("ref"));
    if (fromUrl) document.cookie = refCookie(fromUrl, window.location.protocol === "https:");
    return fromUrl ?? DIRECT_REF;
  } catch {
    return DIRECT_REF;
  }
}

/** SEAM (owned by the growth area). Records a funnel event from the browser. */
export function track(event: FunnelEvent, props?: EventProps): void {
  try {
    if (!POSTHOG_KEY || typeof window === "undefined") return;
    const properties = { ...props, ref: currentRef() };
    void loadAnalytics()
      .then((posthog) => {
        // sendBeacon survives the navigation that often follows (connect, share).
        posthog?.capture(event, properties, { transport: "sendBeacon" });
      })
      .catch(() => undefined);
  } catch {
    // Analytics never breaks the page.
  }
}
