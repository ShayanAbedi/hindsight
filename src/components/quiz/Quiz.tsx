"use client";

import { useState } from "react";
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
    // Cookies blocked: the answers still count for this visit.
  }
}

export interface QuizProps {
  /** The recap is built and is waiting for the quiz to end. */
  ready: boolean;
  /** Runs on every answer, with all the answers so far. */
  onAnswer: (answers: QuizAnswers) => void;
  /** Runs once, on the last answer. */
  onFinish: (answers: QuizAnswers) => void;
  /** The person would rather not, or would rather stop. */
  onSkip: () => void;
}

/**
 * The optional quiz, shown while a recap takes its time to build: three
 * moments answered from memory, one tap each. The recap sets each answer
 * beside what the trades show. After the last answer it shows a guess at the
 * archetype, labelled as a guess, for as long as the build still runs.
 */
export function Quiz({ ready, onAnswer, onFinish, onSkip }: QuizProps) {
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [step, setStep] = useState(0);
  const done = step >= QUIZ_MOMENTS.length;

  function answer(choice: QuizChoice) {
    const id = QUIZ_MOMENTS[step];
    const next = { ...answers, [id]: choice };
    setAnswers(next);
    saveAnswers(next);
    setStep(step + 1);
    onAnswer(next);
    if (step + 1 === QUIZ_MOMENTS.length) {
      track("quiz_finished", { guess: guessArchetype(next) });
      onFinish(next);
    }
  }

  if (done) {
    const guess = guessArchetype(answers);
    return (
      <div className="plate-load-rise border border-line bg-panel p-5" aria-live="polite">
        <p className="font-mono text-[0.68rem] tracking-[0.09em] text-muted uppercase">Our guess, from three answers</p>
        <p className="mt-2.5 font-display text-[2.4rem] leading-[0.98] tracking-[-0.01em]">{ARCHETYPE_NAMES[guess]}</p>
        <p className="mt-2 text-[1.02rem] leading-[1.42]">{GUESS_LINES[guess]}</p>
        <p className="mt-3 text-[0.9rem] leading-[1.42] text-muted">Your trades decide the real one.</p>
      </div>
    );
  }

  const id = QUIZ_MOMENTS[step];
  const moment = MOMENTS[id];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2" aria-hidden>
        {QUIZ_MOMENTS.map((m, i) => (
          <span key={m} className={`h-1 flex-1 ${i <= step ? "bg-paper" : "bg-line"}`} />
        ))}
      </div>
      <div key={id} className="plate-load-rise border border-line bg-panel p-5">
        <p className="font-mono text-[0.78rem]">
          {shortDate(moment.date)}
          {moment.endDate ? `–${shortDate(moment.endDate).split(" ")[1]}` : ""}
          <span className="text-muted">
            {" "}
            · {step + 1} of {QUIZ_MOMENTS.length}
          </span>
        </p>
        <p className="mt-2.5 min-h-[4.2rem] font-display text-[1.55rem] leading-[1.12] text-balance">{moment.quizPrompt}</p>
        <p className="mt-1.5 text-[0.95rem] text-muted">What did you do?</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Your answer">
        {QUIZ_CHOICES.map((choice) => (
          <button
            key={choice.value}
            type="button"
            onClick={() => answer(choice.value)}
            className="min-h-13 border border-line bg-ink px-3 text-[1.02rem] font-semibold transition hover:border-paper active:scale-[0.98] active:bg-paper active:text-ink"
          >
            {choice.label}
          </button>
        ))}
      </div>
      <button type="button" onClick={onSkip} className="self-start font-mono text-[0.72rem] tracking-[0.09em] uppercase underline decoration-line underline-offset-[5px] hover:decoration-paper">
        {ready ? "Skip to my recap →" : "Skip the quiz"}
      </button>
    </div>
  );
}
