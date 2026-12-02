"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import "./Loading.css";

/**
 * The two screens before a recap plays, in the Plate Index look.
 *
 * `LoadingScreen` walks through the four steps of a build while the server
 * works: one row of thirteen squares per quarter of the year, lighting up
 * week by week. It shows a step count, never a percentage, because the wait
 * depends on the brokerage, and it carries the music choice, so picking a
 * track is the tap that lets sound start. When the build is done the recap
 * plays; no screen sits in between. If the build outlasts the steps, the
 * screen gives the wait to the quiz instead of a bare waiting line.
 * `ReadyScreen` is the sample recap's start screen on `/demo`, where there is
 * nothing to wait for.
 */

const WEEKS_PER_QUARTER = 13;
/** How long each step stays up, in ms. Four steps, so the walk-through takes about four and a half seconds. */
export const LOADING_STEP_MS = 1100;

const STEPS: { doing: string; emphasis: string }[] = [
  { doing: "Reading your", emphasis: "accounts." },
  { doing: "Counting your", emphasis: "trades." },
  { doing: "Finding your five", emphasis: "worst days." },
  { doing: "Scoring your", emphasis: "card." },
];

function Stage({ children, right, mark = false }: { children: ReactNode; right: string; mark?: boolean }) {
  return (
    <main className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-black">
      <div className="slide-ground @container flex min-h-dvh w-full max-w-[calc(100dvh*9/16)] min-w-0 flex-col px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))] text-paper">
        <header className="flex items-end justify-between border-b border-paper pb-2.5">
          <Logo className="text-[1.45rem]" />
          <span className="flex items-center gap-2 font-mono text-[0.68rem] tracking-[0.09em] text-muted uppercase">
            {mark && <span aria-hidden className="inline-block size-2 bg-(--plate-blue)" />}
            {right}
          </span>
        </header>
        {children}
      </div>
    </main>
  );
}

/** One quarter of the year: thirteen squares. `state` says whether the row is waiting, lighting up now, or lit. */
function Quarter({ n, state, pulseLast }: { n: number; state: "blank" | "filling" | "filled"; pulseLast: boolean }) {
  return (
    <div className="flex items-center gap-[2.2cqw]">
      <span className="w-[6cqw] font-mono text-[max(0.6rem,2.5cqw)] leading-none tracking-[0.09em] text-muted">Q{n}</span>
      <div className="grid flex-1 grid-cols-13 gap-[1.1cqw]">
        {Array.from({ length: WEEKS_PER_QUARTER }, (_, i) => {
          const last = pulseLast && i === WEEKS_PER_QUARTER - 1;
          return (
            <span
              key={i}
              className={
                "aspect-square border " +
                (state === "blank"
                  ? "border-line"
                  : state === "filled"
                    ? last
                      ? "plate-load-pulse border-(--plate-blue) bg-(--plate-blue)"
                      : "border-paper bg-paper"
                    : "plate-load-week border-line")
              }
              style={
                state === "filling"
                  ? {
                      animationDelay: `${Math.round((i * (LOADING_STEP_MS - 320)) / WEEKS_PER_QUARTER)}ms`,
                    }
                  : undefined
              }
            />
          );
        })}
      </div>
    </div>
  );
}

export interface LoadingScreenProps {
  /** True once the steps have been walked through: the screen then holds on the waiting line. */
  done: boolean;
  /** With `done`: the answer has not come back yet, so there is nothing to say about the brokerage. */
  fetching?: boolean;
  /** The music choice, drawn at the foot of the screen. */
  music?: ReactNode;
  /** With `done`: the quiz, which takes the place of the waiting line. */
  quiz?: ReactNode;
  /** With `quiz`: every question is answered, so the screen says so above the quiz's own last word. */
  quizOver?: boolean;
  /** With `quiz`: the recap is built and waits for the quiz to end. */
  ready?: boolean;
  /** Called once, when the last step has had its time. */
  onDone: () => void;
}

/** Shown while the recap is being fetched or built and there is nothing to play yet. */
export function LoadingScreen({ done, fetching = false, music, quiz, quizOver = false, ready = false, onDone }: LoadingScreenProps) {
  const [step, setStep] = useState(0);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => {
      if (step < STEPS.length - 1) setStep(step + 1);
      else onDoneRef.current();
    }, LOADING_STEP_MS);
    return () => clearTimeout(timer);
  }, [step, done]);

  if (done && quiz) {
    return (
      <Stage right="2026">
        <div className="flex flex-1 flex-col pt-7">
          <div className="plate-load-rise my-auto">
            <p role="status" className="flex items-center gap-2 font-mono text-[0.68rem] tracking-[0.09em] text-muted uppercase">
              <span aria-hidden className="plate-load-pulse inline-block size-2 bg-(--plate-blue)" />
              {ready ? "Your recap is ready" : "Still building · usually under a minute"}
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.3rem,12cqw,3.5rem)] leading-[0.96] tracking-[-0.01em] text-balance">
              {quizOver ? (
                <>
                  Shots <i>called.</i>
                </>
              ) : (
                <>
                  Call your shots <i>first.</i>
                </>
              )}
            </h1>
            <p className="mt-3 max-w-[24rem] bg-ink text-[0.98rem] leading-[1.42] text-muted">
              {quizOver
                ? "Your recap checks them against your trades. Your brokerage is still sending this year's history; keep this tab open."
                : "Three moments from 2026. Say what you did from memory, and your recap checks it against your trades."}
            </p>
            <div className="mt-5">{quiz}</div>
          </div>
          {music && <div className="pt-6">{music}</div>}
        </div>
      </Stage>
    );
  }

  const current = STEPS[step];
  return (
    <Stage right="2026">
      <div className="flex flex-1 flex-col pt-8">
        <div className="my-auto">
          <div aria-hidden className="flex flex-col gap-[1.1cqw] border-y border-paper bg-ink py-[3.4cqw]">
            {STEPS.map((_, q) => (
              <Quarter key={q} n={q + 1} state={done || q < step ? "filled" : q === step ? "filling" : "blank"} pulseLast={done && q === STEPS.length - 1} />
            ))}
          </div>
          <p aria-hidden className="mt-10 flex items-center gap-2 font-mono text-[0.68rem] tracking-[0.09em] text-muted uppercase">
            <span className="plate-load-pulse inline-block size-2 bg-(--plate-blue)" />
            {done ? (fetching ? "Opening your recap" : "Still building") : `Building 2026 · Step ${step + 1} of ${STEPS.length}`}
          </p>
          {done && fetching ? (
            <div className="min-h-[9rem]" />
          ) : done ? (
            <div key="waiting" className="plate-load-rise min-h-[9rem]">
              <h1 className="mt-3 font-display text-[clamp(2.5rem,13cqw,3.9rem)] leading-[0.96] tracking-[-0.01em] text-balance">
                Waiting on <i>your brokerage.</i>
              </h1>
              <p className="mt-4 max-w-[22rem] bg-ink text-[1.02rem] leading-[1.42] text-muted">
                Your brokerage is still sending this year&apos;s history. Usually under a minute. Keep this tab open.
              </p>
            </div>
          ) : (
            <div key={step} className="plate-load-rise min-h-[9rem]" aria-hidden>
              <h1 className="mt-3 font-display text-[clamp(2.5rem,13cqw,3.9rem)] leading-[0.96] tracking-[-0.01em] text-balance">
                {current.doing} <i>{current.emphasis}</i>
              </h1>
            </div>
          )}
          <p role="status" className="sr-only">
            {done && fetching
              ? "Opening your recap."
              : done
                ? "Still building your recap. Your brokerage is still sending this year's history. This page updates on its own."
                : "Building your recap. This page updates on its own."}
          </p>
        </div>
        {music && <div className="pt-6">{music}</div>}
      </div>
    </Stage>
  );
}

export interface ReadyScreenProps {
  /** The mono line above the year: "Ready", "Sample data". */
  status: string;
  /** The sentence under the year. */
  children: ReactNode;
  /** A line under the sentence: what is still on its way, or which sample this is. */
  note?: ReactNode;
  /** The music choice, drawn above the button. */
  music?: ReactNode;
  /** Runs inside the tap, so it may start sound. */
  onOpen: () => void;
}

/** The sample recap's start screen: the year, which sample this is, a music choice, and the one button that plays it. */
export function ReadyScreen({ status, children, note, music, onOpen }: ReadyScreenProps) {
  // Enter opens the recap; focusing without scrolling keeps the year in view on a short screen.
  const openRef = useRef<HTMLButtonElement>(null);
  useEffect(() => openRef.current?.focus({ preventScroll: true }), []);
  return (
    <Stage right={status} mark>
      <div className="plate-load-rise flex flex-1 flex-col pt-[clamp(1.5rem,9cqw,4rem)]">
        <p aria-hidden className="-ml-[0.04em] font-display text-[clamp(6rem,min(62cqw,30dvh),18rem)] leading-[0.78] tracking-[-0.03em]">
          2026
        </p>
        <h1 className="mt-[clamp(1rem,5cqw,2rem)] font-display text-[clamp(2.2rem,11cqw,3.4rem)] leading-[0.98] tracking-[-0.01em] text-balance">{children}</h1>
        {note && <div className="mt-3 bg-ink text-[0.98rem] leading-[1.42] text-muted">{note}</div>}

        <div className="mt-auto flex flex-col gap-5 pt-6">
          {music}
          <button
            type="button"
            ref={openRef}
            onClick={onOpen}
            className="flex min-h-16 w-full items-center justify-between bg-paper px-5 text-left text-[1.15rem] font-semibold text-ink transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
          >
            <span>Play it</span>
            <span aria-hidden>→</span>
          </button>
          <p className="text-center font-mono text-[0.62rem] tracking-[0.09em] text-muted uppercase [@media(max-height:620px)]:hidden">Tap to move · Hold to pause</p>
        </div>
      </div>
    </Stage>
  );
}
