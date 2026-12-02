"use client";

import { useEffect, useState } from "react";
import { normalizeRef } from "@/lib/analytics/ref";
import { ROUTES } from "@/lib/contracts";
import { APP_LABEL, androidIntentUrl, detectInAppBrowser, handoffUrl, type BrowserContext } from "./inAppBrowser";

interface Handoff {
  ctx: BrowserContext;
  url: string;
}

/**
 * The "Open in your browser" step. Android gets a direct handoff to Chrome;
 * iOS gets the menu steps and a copy-link button. Everyone gets "continue
 * here anyway". Before hydration it shows the generic steps.
 */
export function OpenInBrowser() {
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [copied, setCopied] = useState<"idle" | "done" | "failed">("idle");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = normalizeRef(params.get("ref"));
    // Reading the user agent and origin only works after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHandoff({ ctx: detectInAppBrowser(navigator.userAgent), url: handoffUrl(window.location.origin, ref, params.get("vs")) });
  }, []);

  async function copyLink() {
    if (!handoff) return;
    try {
      await navigator.clipboard.writeText(handoff.url);
      setCopied("done");
    } catch {
      setCopied("failed");
    }
  }

  const os = handoff?.ctx.os ?? "other";
  const appName = handoff?.ctx.app ? APP_LABEL[handoff.ctx.app] : "this app";

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber">One quick step</p>
        <h1 className="mt-3 font-display text-5xl font-black leading-[0.95] tracking-tight">Open in your browser</h1>
        <p className="mt-4 text-lg text-paper/80">
          You&apos;re in {appName}&apos;s built-in browser. Brokerage sign-in works best in your phone&apos;s own
          browser, and some brokerages block it here.
        </p>
      </div>

      {os === "android" && handoff && (
        <a
          href={androidIntentUrl(handoff.url)}
          className="flex min-h-14 items-center justify-center rounded-full bg-amber px-6 font-display text-lg font-black text-ink"
        >
          Open in Chrome
        </a>
      )}

      {os !== "android" && (
        <ol className="flex flex-col gap-4">
          <Step n={1}>
            Tap the <span className="font-mono text-amber">•••</span> menu
            {os === "ios" ? " (top or bottom right)" : ""}.
          </Step>
          <Step n={2}>
            Choose <strong>Open in browser</strong>. It may say <em>Open in Safari</em> or{" "}
            <em>Open in external browser</em>.
          </Step>
        </ol>
      )}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={copyLink}
          disabled={!handoff}
          className="min-h-12 rounded-full border border-line px-6 font-display font-bold text-paper disabled:opacity-50"
        >
          {copied === "done" ? "Link copied. Paste it in your browser." : "Copy link"}
        </button>
        {copied === "failed" && handoff && (
          <p className="break-all text-center font-mono text-xs text-muted">{handoff.url}</p>
        )}
      </div>

      <a href={ROUTES.api.authStart} className="text-center text-sm text-muted underline underline-offset-4">
        Continue here anyway
      </a>
    </div>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-4 rounded-2xl bg-panel p-4">
      <span className="font-mono text-2xl font-bold text-amber">{n}</span>
      <span className="text-lg leading-snug">{children}</span>
    </li>
  );
}
