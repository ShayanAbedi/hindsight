"use client";

import type { MouseEvent } from "react";
import { currentRef, track } from "@/lib/analytics/client";
import { ROUTES } from "@/lib/contracts";
import { detectInAppBrowser, openStepHref } from "./inAppBrowser";

export interface ConnectButtonProps {
  /** Where on the page the button sits, recorded with `connect_clicked`. */
  placement: string;
  label?: string;
  /** Show the read-only line under the button. */
  note?: boolean;
  className?: string;
}

export const READ_ONLY_LINE = "Read-only access. We never see or store your brokerage password.";

/**
 * Records `connect_clicked` and starts OAuth. In Instagram, TikTok and
 * Facebook's built-in browsers it goes to the "Open in your browser" step
 * first, keeping `ref`. A plain link underneath, so it works before hydration.
 */
export function ConnectButton({ placement, label = "Connect your brokerage", note = true, className }: ConnectButtonProps) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    const { app } = detectInAppBrowser(navigator.userAgent);
    track("connect_clicked", { placement, inApp: app ?? "none" });
    if (app) {
      event.preventDefault();
      const ref = currentRef();
      window.location.assign(openStepHref(ref === "direct" ? null : ref));
    }
  }

  return (
    <div className={className}>
      <a
        href={ROUTES.api.authStart}
        onClick={onClick}
        className="flex min-h-14 w-full items-center justify-center rounded-full bg-green px-4 text-center font-display text-[clamp(1rem,4.6vw,1.125rem)] font-black tracking-tight text-ink transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
      >
        {label}
      </a>
      {note && <p className="mt-3 text-center text-sm text-muted">{READ_ONLY_LINE}</p>}
    </div>
  );
}
