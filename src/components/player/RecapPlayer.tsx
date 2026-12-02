"use client";

import { useEffect, useMemo, useReducer, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { RecapSummary, SlideId } from "@/lib/contracts";
import { APP } from "@/lib/config";
import { useLook } from "@/components/looks/LookProvider";
import { LOOK_PLAYERS } from "@/components/looks/player";
import { playableSlides } from "@/components/slides/format";
import { SlideTimeProvider } from "@/components/slides/time";
import { GuessProvider, type GuessState } from "./guess";
import { clockReducer, createClock, isPlaying, leadOf, slideProgress, type ClockEvent } from "./clock";
import { LEAD_LINE_MS, LeadInProvider, leadInMs, type LeadInState } from "./leadin";
import { useReducedMotion } from "./useReducedMotion";

export interface RecapPlayerProps {
  summary: RecapSummary;
  /** Demo mode: shows the "sample data" label on the finale. */
  demo?: boolean;
  /** Called once when the finale has been shown. */
  onFinish?: () => void;
  /** Rendered after the finale (share panel, send-to-a-friend, connect prompt). */
  endScreen?: ReactNode;
  /**
   * "fullscreen" (default) covers the viewport, as on /recap and /demo.
   * "embedded" fills its container's width at 9:16, for the landing page:
   * keys work only while it has focus, and it pauses when scrolled out of view.
   */
  variant?: "fullscreen" | "embedded";
  /** Start over after the finale instead of showing the end screen. Defaults to true when embedded. */
  loop?: boolean;
}

/** A press shorter than this is a tap (move); longer is a hold (pause only). */
const TAP_MS = 250;
const TAP_SLOP_PX = 12;
/** How long a tapped guess stays on screen before the story moves on. */
const GUESS_ADVANCE_MS = 550;

/**
 * SEAM (owned by the player area). The stories player: segmented progress
 * bars, tap right or left to move, hold to pause, arrows, space and escape.
 * Each slide opens with its lead-in (`./leadin`); a tap forward during one
 * cuts to the reveal. One clock (`./clock`) drives every moving part.
 */
export function RecapPlayer({ summary, demo = false, onFinish, endScreen, variant = "fullscreen", loop }: RecapPlayerProps) {
  const embedded = variant === "embedded";
  const looping = loop ?? embedded;
  const slides = useMemo(() => playableSlides(summary), [summary]);
  // The look this browser is trying supplies its own slides and chrome; anything it lacks falls back to the default.
  const lookPlayer = LOOK_PLAYERS[useLook()];
  const defOf = (slide: SlideId) => lookPlayer.slides[slide];
  const Chrome = lookPlayer.Chrome;
  const reduced = useReducedMotion();
  // Each slide's lead-in lines. Reduced motion skips them: the slide opens on its content.
  const leadLines = useMemo(
    () => slides.map((slide) => (reduced ? [] : (lookPlayer.slides[slide].leadIn?.(summary) ?? []).filter(Boolean))),
    [slides, lookPlayer, summary, reduced],
  );
  // A slide's time on screen is its lead-in plus its own content.
  const timing = useMemo(() => {
    const leads = leadLines.map(leadInMs);
    return { leads, durations: slides.map((slide, i) => leads[i] + lookPlayer.slides[slide].duration) };
  }, [slides, lookPlayer, leadLines]);
  const [clock, dispatch] = useReducer(clockReducer, timing, (t) => createClock(t.durations, t.leads));
  const rootRef = useRef<HTMLDivElement>(null);
  const playing = isPlaying(clock);

  // A new summary (a rebuild) starts from the top.
  const durationsKey = `${timing.durations.join(",")}|${timing.leads.join(",")}`;
  const lastKey = useRef(durationsKey);

  // The guess made on the opener, kept for this playthrough of this summary.
  const [guess, setGuess] = useState<{ choice: number; of: string } | null>(null);
  // A guess is an answer, so the story moves on by itself: a beat to see the choice land, then the next slide.
  const clockRef = useRef(clock);
  useEffect(() => {
    clockRef.current = clock;
  });
  const afterGuess = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(afterGuess.current), []);
  const guessState = useMemo<GuessState>(
    () => ({
      choice: guess && guess.of === durationsKey ? guess.choice : null,
      choose: (choice) => {
        setGuess({ choice, of: durationsKey });
        const from = clockRef.current.index;
        clearTimeout(afterGuess.current);
        afterGuess.current = setTimeout(() => {
          // Not if the person has already moved on, or back.
          if (clockRef.current.index === from && !clockRef.current.finished) dispatch({ type: "next" });
        }, GUESS_ADVANCE_MS);
      },
    }),
    [guess, durationsKey],
  );
  useEffect(() => {
    if (lastKey.current === durationsKey) return;
    lastKey.current = durationsKey;
    dispatch({ type: "reset", durations: timing.durations, leads: timing.leads });
  }, [durationsKey, timing]);

  // The one clock: animation-frame deltas, capped so a stalled frame cannot skip a slide.
  // The cap is half a second so a browser that throttles frames (in-app browsers under load,
  // embedded panes) still plays close to real time instead of in slow motion.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last: number | null = null;
    const step = (now: number) => {
      if (last !== null) dispatch({ type: "tick", dt: Math.min(now - last, 500) });
      last = now;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // Background tab pauses.
  useEffect(() => {
    const sync = () => dispatch({ type: document.hidden ? "pause" : "resume", reason: "hidden" });
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  // An embedded player pauses while scrolled out of view.
  useEffect(() => {
    const el = rootRef.current;
    if (!embedded || !el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => dispatch({ type: entry.isIntersecting ? "resume" : "pause", reason: "offscreen" }),
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [embedded]);

  // onFinish fires once per mount; a looping player then starts over.
  const finishedOnce = useRef(false);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });
  useEffect(() => {
    if (!clock.finished || slides.length === 0) return;
    if (!finishedOnce.current) {
      finishedOnce.current = true;
      onFinishRef.current?.();
    }
    if (looping) {
      // A new playthrough asks the question again.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGuess(null);
      dispatch({ type: "restart" });
    }
  }, [clock.finished, looping, slides.length]);

  // Keys: on the window when full screen, on the focused player when embedded.
  const onKey = (e: KeyboardEvent | ReactKeyboardEvent) => {
    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const onControl = !!target?.closest("button, a");
    let event: ClockEvent | null = null;
    if (e.key === "ArrowRight") event = { type: "next" };
    else if (e.key === "ArrowLeft") event = { type: "prev" };
    else if ((e.key === " " || e.key === "Spacebar") && !onControl && !clock.finished) event = { type: "toggle", reason: "user" };
    else if (e.key === "Escape" && !clock.finished) event = { type: "goto", index: slides.length - 1 };
    if (!event) return;
    e.preventDefault();
    dispatch(event);
  };
  const onKeyRef = useRef(onKey);
  useEffect(() => {
    onKeyRef.current = onKey;
  });
  useEffect(() => {
    if (embedded) return;
    const handler = (e: KeyboardEvent) => onKeyRef.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [embedded]);

  // Tap left third = back, the rest = forward; press and hold = pause.
  const press = useRef<{ x: number; y: number; at: number } | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    press.current = { x: e.clientX, y: e.clientY, at: performance.now() };
    dispatch({ type: "pause", reason: "hold" });
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    press.current = null;
    dispatch({ type: "resume", reason: "hold" });
    if (!p) return;
    const quick = performance.now() - p.at < TAP_MS;
    const still = Math.abs(e.clientX - p.x) < TAP_SLOP_PX && Math.abs(e.clientY - p.y) < TAP_SLOP_PX;
    if (!quick || !still) return;
    const rect = e.currentTarget.getBoundingClientRect();
    dispatch({ type: e.clientX - rect.left < rect.width / 3 ? "prev" : "next" });
  };
  const onPointerCancel = () => {
    if (!press.current) return;
    press.current = null;
    dispatch({ type: "resume", reason: "hold" });
  };

  const id = slides[clock.index] ?? "finale";
  const def = defOf(id);
  const Slide = def.Component;
  // The slide's content reads a clock that starts when its lead-in ends, so its own timings never move.
  const lead = leadOf(clock);
  const lines = leadLines[clock.index] ?? [];
  const leadIn: LeadInState | null = lead > 0 && lines.length > 0 ? { lines, t: clock.elapsed, lineMs: LEAD_LINE_MS, total: lead } : null;
  const userPaused = clock.pausedBy.includes("user");
  const showEnd = clock.finished && !looping;

  const stage = (
    <div
      className="recap-stage @container relative h-full w-full overflow-hidden bg-ink text-paper"
      role="region"
      aria-roledescription="recap"
      aria-label={`${APP.name}: slide ${clock.index + 1} of ${slides.length}, ${def.label}`}
    >
      <SlideTimeProvider value={{ t: clock.elapsed - lead, reduced, duration: def.duration }}>
        <LeadInProvider value={leadIn}>
          <div key={`${id}-${clock.index}`} className="absolute inset-0" aria-live="polite">
            <GuessProvider value={guessState}>
              <Slide summary={summary} demo={demo} slideId={id} />
            </GuessProvider>
          </div>
        </LeadInProvider>
      </SlideTimeProvider>

      {/* Tap and hold surface, under the controls. */}
      <div
        aria-hidden
        className="absolute inset-0 z-10 cursor-pointer"
        style={{ touchAction: embedded ? "pan-y" : "none" }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={onPointerCancel}
        onContextMenu={(e) => e.preventDefault()}
      />

      <Chrome
        slides={slides}
        index={clock.index}
        progress={(i) => slideProgress(clock, i)}
        paused={userPaused}
        onToggle={() => dispatch({ type: "toggle", reason: "user" })}
        onPrev={() => dispatch({ type: "prev" })}
        onNext={() => dispatch({ type: "next" })}
        embedded={embedded}
      />

      {showEnd && (
        <div className="absolute inset-0 z-30 overflow-y-auto overscroll-contain bg-ink">
          <div className="flex items-center justify-between gap-3 px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
            <button
              type="button"
              onClick={() => dispatch({ type: "prev" })}
              className="font-mono text-xs tracking-[0.14em] text-muted uppercase hover:text-paper"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => {
                setGuess(null);
                dispatch({ type: "restart" });
              }}
              className="font-mono text-xs tracking-[0.14em] text-muted uppercase hover:text-paper"
            >
              Watch again ↺
            </button>
          </div>
          <div className="px-5 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))]">{endScreen}</div>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return (
      <div
        ref={rootRef}
        tabIndex={0}
        onKeyDown={onKey}
        className="relative aspect-[9/16] w-full overflow-hidden rounded-[4%/2.25%] outline-offset-4 focus-visible:outline-2 focus-visible:outline-paper"
      >
        {stage}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="fixed inset-0 z-40 flex items-center justify-center bg-black">
      <div className="h-dvh w-full max-w-[calc(100dvh*9/16)]">{stage}</div>
    </div>
  );
}
