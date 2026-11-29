import type { GuessSection } from "@/lib/contracts";
import { GUESS } from "./scales";

/** Rounds a wrong choice to a number someone might guess: whole under 20, then fives, then two figures. */
function nice(x: number): number {
  if (x < 20) return Math.round(x);
  if (x < 100) return Math.round(x / 5) * 5;
  const step = 10 ** Math.floor(Math.log10(x)) / 2;
  return Math.round(x / step) * step;
}

function choicesAt(n: number, position: number): [number, number, number] | null {
  const options = GUESS.ladders[position].map((m) => (m === 1 ? n : nice(n * m))) as [number, number, number];
  for (let i = 0; i < 3; i++) {
    if (options[i] < 1) return null;
    if (i > 0 && options[i] <= options[i - 1]) return null;
    if (i !== position && Math.max(options[i], n) / Math.min(options[i], n) < GUESS.minRatio) return null;
  }
  return options;
}

/**
 * "How many trades do you think you made?": three ascending choices, one of
 * them the true count `n`. `seed` picks where the true count sits, so the
 * answer is not always in the middle; when nothing clearly smaller than `n`
 * exists (a count of 1 or 2), it moves down until the choices work.
 */
export function guessSection(n: number, seed: number): GuessSection {
  const preferred = ((Math.trunc(seed) % 3) + 3) % 3;
  for (let position = preferred; position >= 0; position--) {
    const options = choicesAt(n, position);
    if (options) return { options, answerIndex: position as 0 | 1 | 2 };
  }
  // Unreachable for n >= 1: position 0 always works.
  return { options: [n, n * 3, n * 6], answerIndex: 0 };
}
