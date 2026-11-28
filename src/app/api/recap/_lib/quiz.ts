import { QUIZ_MOMENTS, type QuizAnswers, type QuizChoice } from "@/lib/contracts";

const CHOICES: readonly QuizChoice[] = ["bought", "sold", "held", "not-watching"];

/** Reads the `pr_quiz` cookie (JSON `QuizAnswers`). Anything unknown is dropped; nothing valid gives null. */
export function parseQuizCookie(value: string | undefined): QuizAnswers | null {
  if (!value) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(decodeURIComponent(value));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const answers: QuizAnswers = {};
  for (const moment of QUIZ_MOMENTS) {
    const choice = (raw as Record<string, unknown>)[moment];
    if (typeof choice === "string" && (CHOICES as readonly string[]).includes(choice)) {
      answers[moment] = choice as QuizChoice;
    }
  }
  return Object.keys(answers).length > 0 ? answers : null;
}
