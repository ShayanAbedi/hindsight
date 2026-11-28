"use client";

import { useEffect } from "react";
import { captureRef, loadAnalytics, track } from "./client";

const VISITED_KEY = "pr_visited";

/**
 * Mounted once in the root layout. Keeps `?ref=` for the session and records
 * `visit` once per browser session. Renders nothing.
 */
export function AnalyticsBoot() {
  useEffect(() => {
    try {
      captureRef();
      let firstInSession = true;
      try {
        firstInSession = window.sessionStorage.getItem(VISITED_KEY) === null;
        window.sessionStorage.setItem(VISITED_KEY, "1");
      } catch {
        // Storage blocked: count the visit anyway.
      }
      if (firstInSession) {
        const params = new URLSearchParams(window.location.search);
        track("visit", {
          path: window.location.pathname,
          handoff: params.get("from") === "inapp",
        });
      } else {
        void loadAnalytics();
      }
    } catch {
      // Analytics never breaks the page.
    }
  }, []);
  return null;
}
