"use client";

import { useState } from "react";

/** Shares a link with the device's share sheet where there is one, otherwise copies it. The link stays on screen if both fail. */
export function CopyLink({ url, text, label, primary = false }: { url: string; text: string; label: string; primary?: boolean }) {
  const [status, setStatus] = useState<string | null>(null);
  const [manual, setManual] = useState(false);

  async function go() {
    setStatus(null);
    try {
      if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("Link copied.");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setManual(true);
      setStatus("Copy the link below.");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={go}
        className={
          primary
            ? "flex min-h-14 w-full items-center justify-center bg-paper px-4 text-[1.05rem] font-semibold text-ink active:scale-[0.98]"
            : "flex min-h-12 w-full items-center justify-center border border-paper px-4 text-[0.95rem] font-semibold hover:bg-paper hover:text-ink"
        }
      >
        {label}
      </button>
      <p role="status" aria-live="polite" className="min-h-4 font-mono text-[0.7rem] text-muted">
        {status}
      </p>
      {manual && <input readOnly value={url} aria-label="Link" onFocus={(e) => e.currentTarget.select()} className="border border-line bg-panel px-3 py-2 font-mono text-[0.8rem]" />}
    </div>
  );
}
