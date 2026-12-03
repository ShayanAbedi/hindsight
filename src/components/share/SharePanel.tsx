"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  DEFAULT_SHARE_DESIGN,
  DEFAULT_SHARE_PALETTE,
  ROUTES,
  SHARE_DESIGNS,
  SHARE_DESIGN_NAMES,
  SHARE_NAME_MAX,
  SHARE_PALETTES,
  SHARE_PALETTE_NAMES,
  type RecapSummary,
  type ShareDesign,
  type SharePalette,
  type ShareRequest,
  type ShareResponse,
} from "@/lib/contracts";
import { track } from "@/lib/analytics/client";
import { APP } from "@/lib/config";
import { PALETTES } from "@/lib/share/looks/plate/palettes";
import { previewImageUrl, type DemoPersona } from "@/lib/share/urls";
import { cleanShareName } from "@/lib/share/versus";
import { forgetChallenger, readVsCookie } from "@/components/vs/cookie";
import { Confetti } from "./Confetti";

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

/** The request that stores these choices; also how the panel tells whether the stored card already has them. */
function requestKey(design: ShareDesign, palette: SharePalette, name: string): string {
  const body: ShareRequest = { showDollars: false, design, palette, name };
  return JSON.stringify(body);
}

const KICKER = "font-mono text-[0.68rem] leading-tight tracking-[0.09em] uppercase";
const PRIMARY = "flex min-h-14 flex-1 items-center justify-center bg-paper px-4 text-[1.02rem] font-semibold text-ink transition active:scale-[0.98] disabled:opacity-40";
const SECONDARY = "flex min-h-14 flex-1 items-center justify-center border border-paper px-4 text-[1.02rem] font-semibold transition hover:bg-paper hover:text-ink active:scale-[0.98] disabled:opacity-40";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

/**
 * The end of the recap: the Share Card in four designs to swipe between and
 * five palettes, at two shapes; native share with the image file, save, copy
 * link; and the head to head with a friend. No design shows a dollar amount,
 * so there is nothing to opt in to. Each image is a plain `<img>` so it can
 * be long-pressed and saved where sharing and downloads are blocked.
 */
export function SharePanel({ summary, demo = false }: SharePanelProps) {
  const persona: DemoPersona | undefined = demo ? (summary.mode === "holdings" ? "holder" : "trader") : undefined;

  const [design, setDesign] = useState<ShareDesign>(DEFAULT_SHARE_DESIGN);
  const [palette, setPalette] = useState<SharePalette>(DEFAULT_SHARE_PALETTE);
  const [size, setSize] = useState<PanelSize>("story");
  const [file, setFile] = useState<File | null>(null);
  const [caps, setCaps] = useState<Capabilities>({ share: false, download: true, touch: false });
  const [status, setStatus] = useState<string | null>(null);
  const [manualLink, setManualLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [challenger, setChallenger] = useState<string | null>(null);
  /** The challenge link once it is made, and how it left: said back beside the button that made it. */
  const [sent, setSent] = useState<{ link: string; how: "copied" | "shared" | "manual" } | null>(null);
  /** False until the panel knows whether this session already has a card (demo mode never has one). */
  const [loaded, setLoaded] = useState(demo);
  /** The stored card and the choices it was last saved with. */
  const saved = useRef<{ response: ShareResponse; key: string } | null>(null);
  const pending = useRef<{ promise: Promise<ShareResponse>; key: string } | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const nameId = useId();

  const stamp = encodeURIComponent(summary.generatedAt);
  const imageUrl = (d: ShareDesign) => `${previewImageUrl({ size, showDollars: false, demo: persona, design: d, palette })}&r=${stamp}`;
  const src = imageUrl(design);
  const fileName = `${slug(APP.name)}-2026-${slug(summary.archetype.name)}-${design}-${palette}-${size}.png`;
  const shareText = `My 2026 in the market: ${summary.archetype.name}. What's yours?`;
  const alt = `${summary.archetype.name}: ${summary.roast.text}`;

  useEffect(() => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const share = typeof navigator.share === "function";
    // Feature detection and the challenge cookie have to wait for the browser; the first render matches the server's.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCaps({ share, touch, download: !share || window.matchMedia("(pointer: fine)").matches });
    if (!demo) setChallenger(readVsCookie(document.cookie));
  }, [demo]);

  // A second visit starts from the card already made, so sharing again never
  // resets its design, palette or name to the defaults.
  useEffect(() => {
    if (demo) return;
    let live = true;
    fetch(ROUTES.api.share)
      .then((r) => (r.status === 200 ? (r.json() as Promise<ShareResponse>) : null))
      .then((existing) => {
        if (!live || !existing || saved.current) return;
        const d = existing.card.design ?? DEFAULT_SHARE_DESIGN;
        const p = existing.card.palette ?? DEFAULT_SHARE_PALETTE;
        const n = existing.card.name ?? "";
        saved.current = { response: existing, key: requestKey(d, p, n) };
        setDesign(d);
        setPalette(p);
        setName(n);
        const el = rail.current;
        const child = el?.children[SHARE_DESIGNS.indexOf(d)] as HTMLElement | undefined;
        if (el && child) el.scrollTo({ left: child.offsetLeft + child.offsetWidth / 2 - el.clientWidth / 2, behavior: "auto" });
      })
      .catch(() => undefined)
      .finally(() => {
        if (live) setLoaded(true);
      });
    return () => {
      live = false;
    };
  }, [demo]);

  // Keep the chosen image as a File, ready before any tap: a share sheet must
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

  // The design in the middle of the carousel is the chosen one.
  const onScroll = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    const middle = el.scrollLeft + el.clientWidth / 2;
    let nearest = 0;
    let distance = Infinity;
    Array.from(el.children).forEach((child, i) => {
      const c = child as HTMLElement;
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - middle);
      if (d < distance) {
        distance = d;
        nearest = i;
      }
    });
    setDesign((current) => (SHARE_DESIGNS[nearest] === current ? current : SHARE_DESIGNS[nearest]));
  }, []);

  const goTo = (index: number) => {
    const el = rail.current;
    const child = el?.children[Math.max(0, Math.min(SHARE_DESIGNS.length - 1, index))] as HTMLElement | undefined;
    if (!el || !child) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: child.offsetLeft + child.offsetWidth / 2 - el.clientWidth / 2, behavior: reduced ? "auto" : "smooth" });
  };
  const designIndex = SHARE_DESIGNS.indexOf(design);

  /** The public card, created or updated so it carries the design, palette and name now chosen. */
  const ensureCard = useCallback(async (): Promise<ShareResponse> => {
    const cleaned = cleanShareName(name);
    if (!cleaned.ok) throw Object.assign(new Error("name"), { name: "NameError" });
    const key = requestKey(design, palette, cleaned.name ?? "");
    if (saved.current?.key === key) return saved.current.response;
    if (pending.current?.key === key) return pending.current.promise;
    const promise = (async () => {
      const response = await fetch(ROUTES.api.share, { method: "POST", headers: { "content-type": "application/json" }, body: key });
      if (!response.ok) throw new Error(`share ${response.status}`);
      const data = (await response.json()) as ShareResponse;
      saved.current = { response: data, key };
      return data;
    })().finally(() => {
      if (pending.current?.key === key) pending.current = null;
    });
    pending.current = { promise, key };
    return promise;
  }, [design, palette, name]);

  // Once a public card exists, keep it in step with the style on screen, so the link never shows an older choice.
  useEffect(() => {
    if (demo || !saved.current) return;
    const timer = setTimeout(() => void ensureCard().catch(() => undefined), 700);
    return () => clearTimeout(timer);
  }, [demo, design, palette, ensureCard]);

  /** The public link. Demo mode links to the demo instead. */
  const ensureLink = useCallback(async (): Promise<string> => {
    if (demo) return `${window.location.origin}${ROUTES.demo}`;
    return (await ensureCard()).url;
  }, [demo, ensureCard]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setStatus(null);
    setNameError(null);
    try {
      await action();
    } catch (e) {
      const kind = (e as Error).name;
      if (kind === "AbortError") return;
      if (kind === "NameError") setNameError("A name can have letters, numbers, spaces, dots, dashes and underscores.");
      else if (kind === "NotAllowedError") setStatus("Your link is ready. Tap again.");
      else setStatus("Something went wrong. Try again.");
    } finally {
      setBusy(false);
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

  /**
   * Makes the challenge link and hands it over: the share sheet on a phone,
   * the clipboard elsewhere. Either way the link and what to do with it are
   * then shown under the button, so a copy that made no sound is not a dead end.
   */
  const challenge = () =>
    run(async () => {
      const { card, url } = await ensureCard();
      const link = `${new URL(url).origin}${ROUTES.vs(card.id)}`;
      if (caps.share && caps.touch) {
        try {
          await navigator.share({ text: "Can you beat my 2026?", url: link });
          return setSent({ link, how: "shared" });
        } catch (e) {
          // Closed the share sheet: the link is still shown below. Any other failure falls through to the clipboard.
          if ((e as Error).name === "AbortError") return setSent({ link, how: "manual" });
        }
      }
      try {
        await navigator.clipboard.writeText(link);
        setSent({ link, how: "copied" });
      } catch {
        setSent({ link, how: "manual" });
      }
    });

  const answer = () =>
    run(async () => {
      if (!challenger) return;
      const { card } = await ensureCard();
      forgetChallenger();
      if (card.id === challenger) return setChallenger(null);
      track("challenge_finished", { archetype: card.archetype.id });
      window.location.assign(ROUTES.vsResult(challenger, card.id));
    });

  const ready = file !== null && !busy && loaded;

  return (
    <section aria-labelledby={titleId} className="mx-auto flex w-full max-w-md flex-col gap-5 text-paper">
      <Confetti />
      {challenger && (
        <div className="flex flex-col gap-3 border border-paper bg-panel p-5">
          <p className={`${KICKER} flex items-center gap-2`}>
            <span aria-hidden className="inline-block size-2 bg-(--plate-blue)" />
            You were challenged
          </p>
          <p className="font-display text-[1.9rem] leading-[1.03]">Your card is done. See who takes it.</p>
          <button type="button" onClick={answer} disabled={busy || !loaded} className={`${PRIMARY} ${FOCUS} flex-none`}>
            See the head to head →
          </button>
          <p className="text-[0.85rem] leading-snug text-muted">This makes your card&apos;s public page, with scores and facts only. No dollar amounts.</p>
        </div>
      )}

      <div className="flex items-baseline justify-between border-b border-paper pb-2">
        <h2 id={titleId} className={KICKER}>
          Your card
        </h2>
        <p className={`${KICKER} text-muted`}>{caps.touch ? "Swipe for styles" : "Four styles"}</p>
      </div>

      {/* The carousel: scroll-snap, so a swipe, a trackpad and the arrow keys all work on their own. */}
      <div className="relative">
        <div
          ref={rail}
          onScroll={onScroll}
          role="group"
          aria-roledescription="carousel"
          aria-label="Card styles"
          tabIndex={0}
          className={`flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${size === "square" ? "px-[11%]" : "px-[18%]"} ${FOCUS}`}
        >
          {SHARE_DESIGNS.map((d, i) => (
            <figure key={d} role="group" aria-roledescription="slide" aria-label={`${SHARE_DESIGN_NAMES[d]}, ${i + 1} of ${SHARE_DESIGNS.length}`} className={`shrink-0 snap-center ${size === "square" ? "w-[78%]" : "w-[64%]"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG; must stay a plain image so it can be long-pressed and saved */}
              <img
                key={imageUrl(d)}
                src={imageUrl(d)}
                alt={d === design ? alt : `${SHARE_DESIGN_NAMES[d]} style`}
                width={1080}
                height={size === "story" ? 1920 : 1080}
                loading={d === design ? "eager" : "lazy"}
                onClick={() => d !== design && goTo(i)}
                className={`h-auto w-full border bg-panel transition-opacity ${d === design ? "border-paper" : "cursor-pointer border-line opacity-55"}`}
              />
            </figure>
          ))}
        </div>
        {!caps.touch && (
          <>
            <button type="button" onClick={() => goTo(designIndex - 1)} disabled={designIndex === 0} aria-label="Previous style" className={`absolute top-1/2 left-0 flex size-10 -translate-y-1/2 items-center justify-center border border-paper bg-ink text-lg disabled:opacity-30 ${FOCUS}`}>
              ←
            </button>
            <button type="button" onClick={() => goTo(designIndex + 1)} disabled={designIndex === SHARE_DESIGNS.length - 1} aria-label="Next style" className={`absolute top-1/2 right-0 flex size-10 -translate-y-1/2 items-center justify-center border border-paper bg-ink text-lg disabled:opacity-30 ${FOCUS}`}>
              →
            </button>
          </>
        )}
      </div>

      <div className="flex flex-col items-center gap-2.5">
        <div className="flex items-center gap-2">
          {SHARE_DESIGNS.map((d, i) => (
            <button key={d} type="button" onClick={() => goTo(i)} aria-label={`${SHARE_DESIGN_NAMES[d]} style`} aria-current={d === design} className={`flex size-6 items-center justify-center ${FOCUS}`}>
              <span className={`block h-1.5 transition-all ${d === design ? "w-5 bg-paper" : "w-1.5 bg-line"}`} />
            </button>
          ))}
        </div>
        <p className={KICKER} aria-live="polite">
          {SHARE_DESIGN_NAMES[design]} <span className="text-muted">· {SHARE_PALETTE_NAMES[palette]}</span>
        </p>
        <p className="text-center font-mono text-[0.68rem] text-muted">{caps.touch ? "Press and hold the card to save it." : "Right-click the card to copy or save it."}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div role="radiogroup" aria-label="Colours" className="flex items-center gap-2.5">
          {SHARE_PALETTES.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={palette === p}
              aria-label={SHARE_PALETTE_NAMES[p]}
              title={SHARE_PALETTE_NAMES[p]}
              onClick={() => setPalette(p)}
              className={`flex size-9 items-center justify-center border ${palette === p ? "border-paper" : "border-transparent"} ${FOCUS}`}
            >
              <span className="flex size-6 items-end justify-end border border-paper/40" style={{ background: PALETTES[p].ground }}>
                <span className="block size-2.5" style={{ background: PALETTES[p].mark }} />
              </span>
            </button>
          ))}
        </div>
        <div role="radiogroup" aria-label="Image shape" className="flex border border-line p-1">
          {SIZES.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={size === s.id} onClick={() => setSize(s.id)} className={`px-3 py-1.5 font-mono text-[0.7rem] ${size === s.id ? "bg-paper text-ink" : "text-muted"} ${FOCUS}`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {caps.share ? (
          <button type="button" onClick={share} disabled={!ready} className={`${PRIMARY} ${FOCUS}`}>
            Share
          </button>
        ) : null}
        {caps.download ? (
          <button type="button" onClick={download} disabled={!ready} className={`${caps.share ? SECONDARY : PRIMARY} ${FOCUS}`}>
            Save image
          </button>
        ) : null}
        <button type="button" onClick={copyLink} disabled={busy || !loaded} className={`${SECONDARY} ${FOCUS}`}>
          Copy link
        </button>
      </div>

      <p role="status" aria-live="polite" className="min-h-5 font-mono text-[0.72rem] text-muted">
        {status}
      </p>
      {manualLink ? (
        <input readOnly value={manualLink} aria-label="Share link" onFocus={(e) => e.currentTarget.select()} className="border border-line bg-panel px-3 py-2 font-mono text-sm" />
      ) : null}

      <div className="flex flex-col gap-3 border border-paper bg-panel p-5">
        <p className={`${KICKER} text-muted`}>Vs a friend</p>
        <p className="font-display text-[1.9rem] leading-[1.03]">
          Go <i>head to head.</i>
        </p>
        <p className="text-[0.95rem] leading-[1.42] text-muted">
          Send a friend your challenge link. When they unwrap their own 2026, you both see the two Trader Cards side by side: six scores, one winner.
        </p>
        {demo ? (
          <p className="border-t border-line pt-3 text-[0.95rem] leading-[1.42]">This is sample data, so there is no card to challenge with. Unwrap your own 2026 and the challenge link is here at the end.</p>
        ) : (
          <>
            <label htmlFor={nameId} className={`${KICKER} mt-1`}>
              Your name
            </label>
            <input
              id={nameId}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameError(null);
              }}
              maxLength={SHARE_NAME_MAX}
              autoComplete="nickname"
              placeholder="Optional"
              aria-invalid={nameError ? true : undefined}
              aria-describedby={`${nameId}-hint`}
              className="border border-line bg-ink px-3 py-2.5 text-[1rem] placeholder:text-muted/70 focus:border-paper focus:outline-none"
            />
            <p id={`${nameId}-hint`} className="text-[0.82rem] leading-snug text-muted" role={nameError ? "alert" : undefined}>
              {nameError ?? "So they know it's you. Optional, shown on your card's page."}
            </p>
            <button type="button" onClick={challenge} disabled={busy || !loaded} className={`${sent ? SECONDARY : PRIMARY} ${FOCUS} flex-none`}>
              {sent ? (sent.how === "copied" ? "Copy it again" : "Send it again") : "Challenge a friend →"}
            </button>
            <div role="status" aria-live="polite">
              {sent ? (
                <div className="flex flex-col gap-2.5 border-t border-paper pt-4">
                  <p className={`${KICKER} flex items-center gap-2`}>
                    <span aria-hidden className="inline-block size-2 bg-(--plate-blue)" />
                    {sent.how === "copied" ? "Challenge link copied" : "Your challenge link"}
                  </p>
                  <input readOnly value={sent.link} aria-label="Challenge link" onFocus={(e) => e.currentTarget.select()} className="border border-line bg-ink px-3 py-2.5 font-mono text-[0.82rem]" />
                  <ol className="flex list-decimal flex-col gap-1 pl-5 text-[0.95rem] leading-[1.42]">
                    <li>{sent.how === "copied" ? "Paste it in a message to a friend." : sent.how === "shared" ? "Sent. You can copy it from here to send it to someone else." : "Copy it and send it to a friend."}</li>
                    <li>They open it and unwrap their own 2026.</li>
                    <li>They land on the result, your card beside theirs, with a button to send it back to you.</li>
                  </ol>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>

      {demo ? <p className="font-mono text-[0.7rem] text-muted">Sample data. Sharing here creates no public link.</p> : null}
    </section>
  );
}
