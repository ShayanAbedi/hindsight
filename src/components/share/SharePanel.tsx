"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ROUTES, type RecapSummary, type ShareRequest, type ShareResponse } from "@/lib/contracts";
import { APP } from "@/lib/config";
import { hasPrivateFigures } from "@/lib/share/project";
import { previewImageUrl, type DemoPersona } from "@/lib/share/urls";

export interface SharePanelProps {
  summary: RecapSummary;
  /** Demo mode: buttons work for screen recording but no public link is created. */
  demo?: boolean;
}

type PanelSize = "story" | "square";

interface Capabilities {
  share: boolean;
  /** Desktop, or anywhere sharing is missing. In-app browsers may still block it, hence the visible image. */
  download: boolean;
  touch: boolean;
}

const SIZES: { id: PanelSize; label: string }[] = [
  { id: "story", label: "Story 9:16" },
  { id: "square", label: "Square 1:1" },
];

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/**
 * The share panel shown after the finale: a preview of the Share Card, the
 * dollars opt-in, native share with the image file, download, copy link and a
 * "send it to one friend" prompt. The image itself is always on screen so it
 * can be long-pressed and saved where sharing and downloads are blocked.
 */
export function SharePanel({ summary, demo = false }: SharePanelProps) {
  const persona: DemoPersona | undefined = demo ? (summary.mode === "holdings" ? "holder" : "trader") : undefined;
  const canShowDollars = hasPrivateFigures(summary);

  const [size, setSize] = useState<PanelSize>("story");
  const [showDollars, setShowDollars] = useState(false);
  const [link, setLink] = useState<{ url: string; showDollars: boolean } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [caps, setCaps] = useState<Capabilities>({ share: false, download: true, touch: false });
  const [status, setStatus] = useState<string | null>(null);
  const [manualLink, setManualLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef<Promise<string> | null>(null);
  const titleId = useId();

  const src = `${previewImageUrl({ size, showDollars, demo: persona })}&r=${encodeURIComponent(summary.generatedAt)}`;
  const fileName = `${slug(APP.name)}-2026-${slug(summary.archetype.name)}-${size}.png`;
  const shareText = `My 2026 in the market: ${summary.archetype.name}. What's yours?`;

  useEffect(() => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const share = typeof navigator.share === "function";
    // Feature detection has to wait for the browser; the first render matches the server's.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCaps({ share, touch, download: !share || window.matchMedia("(pointer: fine)").matches });
  }, []);

  // Keep the current image as a File, ready before any tap: a share sheet must
  // open within the tap's user activation, which a slow fetch would use up.
  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFile(null);
    fetch(src, { signal: controller.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`image ${r.status}`))))
      .then((blob) => setFile(new File([blob], fileName, { type: "image/png" })))
      .catch((e: unknown) => {
        if ((e as Error).name !== "AbortError") setStatus("The image didn't load. Try again in a moment.");
      });
    return () => controller.abort();
  }, [src, fileName]);

  const requestCard = useCallback(async (dollars: boolean) => {
    const body: ShareRequest = { showDollars: dollars };
    const response = await fetch(ROUTES.api.share, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`share ${response.status}`);
    const data = (await response.json()) as ShareResponse;
    setLink({ url: data.url, showDollars: dollars });
    return data.url;
  }, []);

  /** The public link, created or updated on first use. Demo mode links to the demo instead. */
  const ensureLink = useCallback(async (): Promise<string> => {
    if (demo) return `${window.location.origin}${ROUTES.demo}`;
    if (link && link.showDollars === showDollars) return link.url;
    pending.current ??= requestCard(showDollars).finally(() => {
      pending.current = null;
    });
    return pending.current;
  }, [demo, link, showDollars, requestCard]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setStatus(null);
    try {
      await action();
    } catch (e) {
      const name = (e as Error).name;
      if (name === "AbortError") return;
      if (name === "NotAllowedError") setStatus("Your link is ready. Tap Share again.");
      else setStatus("Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function toggleDollars() {
    const next = !showDollars;
    setShowDollars(next);
    // Once a link exists, it follows the toggle so the public card never shows more than chosen.
    if (!demo && link) {
      void requestCard(next).catch(() => setStatus("Couldn't update your link. Try again."));
    }
  }

  const share = () =>
    run(async () => {
      if (!file) return;
      const url = await ensureLink();
      const full: ShareData = { files: [file], title: APP.name, text: shareText, url };
      if (navigator.canShare?.(full)) await navigator.share(full);
      else if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `${shareText} ${url}` });
      else await navigator.share({ title: APP.name, text: shareText, url });
    });

  const download = () =>
    run(async () => {
      if (!file) return;
      const href = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = href;
      a.download = file.name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 10_000);
    });

  async function copy(url: string, done: string) {
    try {
      await navigator.clipboard.writeText(url);
      setManualLink(null);
      setStatus(done);
    } catch {
      setManualLink(url);
      setStatus("Copy the link below.");
    }
  }

  const copyLink = () => run(async () => copy(await ensureLink(), "Link copied."));

  const sendToFriend = () =>
    run(async () => {
      const url = await ensureLink();
      if (caps.share) await navigator.share({ text: "Saw my 2026 trader type. What's yours?", url });
      else await copy(url, "Link copied. Send it to one friend.");
    });

  const ready = file !== null && !busy;
  const button =
    "rounded-full px-5 py-3 font-display text-base font-bold transition disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

  return (
    <section aria-labelledby={titleId} className="mx-auto flex w-full max-w-md flex-col gap-5 text-paper">
      <h2 id={titleId} className="font-display text-2xl font-black uppercase tracking-tight">
        Share your card
      </h2>

      <figure className="flex flex-col items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG; must stay a plain image so it can be long-pressed and saved */}
        <img
          key={src}
          src={src}
          alt={`${summary.archetype.name}: ${summary.roast.text}`}
          width={1080}
          height={size === "story" ? 1920 : 1080}
          className={`h-auto w-auto max-w-full rounded-xl border border-line bg-panel ${size === "story" ? "max-h-[62svh]" : "max-h-[50svh]"}`}
        />
        <figcaption className="text-center font-mono text-xs text-muted">
          {caps.touch ? "Press and hold the image to save it." : "Right-click the image to copy or save it."}
        </figcaption>
      </figure>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Image shape" className="flex rounded-full border border-line p-1">
          {SIZES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={size === s.id}
              onClick={() => setSize(s.id)}
              className={`rounded-full px-3 py-1.5 font-mono text-xs ${size === s.id ? "bg-paper text-ink" : "text-muted"}`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <label className={`flex items-center gap-3 text-sm ${canShowDollars ? "" : "opacity-50"}`}>
          <span>Show dollar amounts</span>
          <button
            type="button"
            role="switch"
            aria-checked={showDollars}
            disabled={!canShowDollars}
            onClick={toggleDollars}
            className={`relative h-7 w-12 rounded-full border border-line transition ${showDollars ? "bg-green" : "bg-panel"}`}
          >
            <span
              className={`absolute top-0.5 h-5.5 w-5.5 rounded-full bg-paper transition-all ${showDollars ? "left-6" : "left-0.5"}`}
            />
          </button>
        </label>
      </div>
      {!canShowDollars ? <p className="-mt-3 text-xs text-muted">This recap has no dollar amounts to show.</p> : null}

      <div className="flex flex-wrap gap-3">
        {caps.share ? (
          <button type="button" onClick={share} disabled={!ready} className={`${button} flex-1 bg-green text-ink`}>
            Share
          </button>
        ) : null}
        {caps.download ? (
          <button
            type="button"
            onClick={download}
            disabled={!ready}
            className={`${button} flex-1 ${caps.share ? "border border-line" : "bg-green text-ink"}`}
          >
            Download
          </button>
        ) : null}
        <button type="button" onClick={copyLink} disabled={busy} className={`${button} flex-1 border border-line`}>
          Copy link
        </button>
      </div>

      <p role="status" aria-live="polite" className="min-h-5 font-mono text-xs text-muted">
        {status}
      </p>
      {manualLink ? (
        <input
          readOnly
          value={manualLink}
          aria-label="Share link"
          onFocus={(e) => e.currentTarget.select()}
          className="rounded-lg border border-line bg-panel px-3 py-2 font-mono text-sm"
        />
      ) : null}

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-panel p-5">
        <p className="font-display text-xl font-black">Send it to one friend</p>
        <p className="text-sm text-muted">Pick the one person who&apos;d want to see theirs. Same link, no sign-up to look.</p>
        <button type="button" onClick={sendToFriend} disabled={busy} className={`${button} self-start bg-paper text-ink`}>
          Send it
        </button>
      </div>

      {demo ? <p className="font-mono text-xs text-muted">Sample data. Sharing here creates no public link.</p> : null}
    </section>
  );
}
