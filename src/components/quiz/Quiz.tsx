"use client";

import { useState } from "react";
import { ConnectButton } from "@/components/connect/ConnectButton";
import { track } from "@/lib/analytics/client";
import { ARCHETYPE_NAMES, QUIZ_MOMENTS, type QuizAnswers, type QuizChoice } from "@/lib/contracts";
import { MOMENTS } from "@/lib/moments";
import { GUESS_LINES, QUIZ_CHOICES, guessArchetype, quizCookie } from "./guess";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDate(iso: string): string {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function saveAnswers(answers: QuizAnswers) {
  try {
    document.cookie = quizCookie(answers, window.location.protocol === "https:");
  } catch {
    // Cookies blocked: the recap falls back to plain slides.
  }
}

/** "How did you play 2026?": five moments, then a labelled guess and the connect button. */
export function Quiz() {
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [step, setStep] = useState(0);
  const done = step >= QUIZ_MOMENTS.length;

  function answer(choice: QuizChoice) {
    const id = QUIZ_MOMENTS[step];
    const next = { ...answers, [id]: choice };
    setAnswers(next);
    saveAnswers(next);
    setStep(step + 1);
    if (step + 1 === QUIZ_MOMENTS.length) {
      track("quiz_finished", { guess: guessArchetype(next) });
    }
  }

  function restart() {
    setAnswers({});
    setStep(0);
  }

  if (done) {
    const guess = guessArchetype(answers);
    return (
      <div className="flex flex-col gap-6" aria-live="polite">
        <div className="rounded-3xl border border-line bg-panel p-6">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet">Our guess, from five answers</p>
          <p className="mt-3 font-display text-5xl font-black leading-[0.95] tracking-tight">{ARCHETYPE_NAMES[guess]}</p>
          <p className="mt-3 text-lg text-paper/80">{GUESS_LINES[guess]}</p>
          <p className="mt-4 text-sm text-muted">It&apos;s only a guess. Your trades decide the real one.</p>
        </div>
        <ConnectButton placement="quiz" label="Connect to see your real answer" />
        <button type="button" onClick={restart} className="text-sm text-muted underline underline-offset-4">
          Take the quiz again
        </button>
      </div>
    );
  }

  const id = QUIZ_MOMENTS[step];
  const moment = MOMENTS[id];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-2" aria-hidden>
        {QUIZ_MOMENTS.map((m, i) => (
          <span key={m} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-violet" : "bg-line"}`} />
        ))}
      </div>
      <div className="min-h-44 rounded-3xl border border-line bg-panel p-6">
        <p className="font-mono text-sm text-violet">
          {shortDate(moment.date)}
          {moment.endDate ? `–${shortDate(moment.endDate).split(" ")[1]}` : ""}
          <span className="text-muted">
            {" "}
            · {step + 1} of {QUIZ_MOMENTS.length}
          </span>
        </p>
        <p className="mt-3 font-display text-2xl font-bold leading-tight">{moment.quizPrompt}</p>
        <p className="mt-2 text-muted">What did you do?</p>
      </div>
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Your answer">
        {QUIZ_CHOICES.map((choice) => (
          <button
            key={choice.value}
            type="button"
            onClick={() => answer(choice.value)}
            className="min-h-14 rounded-2xl border border-line bg-ink px-3 font-display text-lg font-bold transition hover:border-violet active:scale-[0.98] active:bg-violet active:text-ink"
          >
            {choice.label}
          </button>
        ))}
      </div>
    </div>
  );
}
