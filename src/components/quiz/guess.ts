import {
  ARCHETYPE_NAMES,
  COOKIES,
  QUIZ_MOMENTS,
  SESSION_TTL_SECONDS,
  type ArchetypeId,
  type QuizAnswers,
  type QuizChoice,
} from "@/lib/contracts";

export const QUIZ_CHOICES: { value: QuizChoice; label: string }[] = [
  { value: "bought", label: "Bought" },
  { value: "sold", label: "Sold" },
  { value: "held", label: "Held" },
  { value: "not-watching", label: "Wasn't watching" },
];

/** Archetypes a quiz can guess. "full-port" needs a ticker, so it is never guessed. */
export type GuessableArchetype = Exclude<ArchetypeId, "full-port">;

/**
 * A playful guess at the archetype from five quiz answers, first match wins.
 * It is labelled as a guess on screen; the real archetype comes from the
 * person's trades (src/lib/stats).
 */
export function guessArchetype(answers: QuizAnswers): GuessableArchetype {
  const all = QUIZ_MOMENTS.map((id) => answers[id]);
  const count = (choice: QuizChoice) => all.filter((a) => a === choice).length;
  const bought = count("bought");
  const sold = count("sold");
  const held = count("held");
  const away = count("not-watching");
  const listingBuys = (answers["spcx-listing"] === "bought" ? 1 : 0) + (answers["ant-listing"] === "bought" ? 1 : 0);
  const dipBuys = (answers["mar-low"] === "bought" ? 1 : 0) + (answers["nov5-selloff"] === "bought" ? 1 : 0);

  if (listingBuys === 2) return "ipo-tourist";
  if (dipBuys === 2) return "knife-catcher";
  if (bought + sold === QUIZ_MOMENTS.length) return "human-algo";
  if (bought >= 1 && sold >= 1 && bought + sold >= 3) return "scalper";
  if (listingBuys === 1) return "ipo-tourist";
  if (answers["nov5-selloff"] === "bought") return "knife-catcher";
  if (held >= 4) return "diamond-hands";
  if (sold >= 2 && bought === 0) return "dry-powder";
  if (away >= 4) return "dca-bot";
  if (held >= 2 && held + away === QUIZ_MOMENTS.length) return "diamond-hands";
  return "retail-flow";
}

export function guessName(answers: QuizAnswers): string {
  return ARCHETYPE_NAMES[guessArchetype(answers)];
}

/** One line under the guess, per archetype. Teases; never advises. */
export const GUESS_LINES: Record<GuessableArchetype, string> = {
  "theta-gang": "Selling time to strangers.",
  "lotto-desk": "Every Friday is a draw.",
  "ipo-tourist": "First in line on listing day.",
  "knife-catcher": "Red days look like sales to you.",
  "human-algo": "You trade like it is a job.",
  scalper: "In, out, next.",
  "human-etf": "A little of everything.",
  "dca-bot": "Something was buying. It may not have been you.",
  "dividend-aristocrat": "Quietly collecting.",
  "dry-powder": "Waiting for the right moment.",
  "new-listing": "Fresh to the market.",
  "diamond-hands": "Nothing moved you.",
  "retail-flow": "A bit of everything, a bit of nothing.",
};

const VALID: ReadonlySet<string> = new Set(QUIZ_CHOICES.map((c) => c.value));

/** Keeps only the five quiz moments with valid choices. */
export function cleanAnswers(input: unknown): QuizAnswers {
  const out: QuizAnswers = {};
  if (!input || typeof input !== "object") return out;
  for (const id of QUIZ_MOMENTS) {
    const value = (input as Record<string, unknown>)[id];
    if (typeof value === "string" && VALID.has(value)) out[id] = value as QuizChoice;
  }
  return out;
}

/** Cookie value for `COOKIES.quiz`: URI-encoded JSON. */
export function serializeQuizAnswers(answers: QuizAnswers): string {
  return encodeURIComponent(JSON.stringify(cleanAnswers(answers)));
}

/**
 * Parses the `pr_quiz` cookie value, whether or not it is still URI-encoded.
 * Returns null when it is missing, malformed or empty. Safe for the data area
 * to use when building `RecapInput.quiz`.
 */
export function parseQuizAnswers(value: string | null | undefined): QuizAnswers | null {
  if (!value) return null;
  for (const candidate of [value, safeDecode(value)]) {
    if (candidate === null) continue;
    try {
      const answers = cleanAnswers(JSON.parse(candidate));
      return Object.keys(answers).length > 0 ? answers : null;
    } catch {
      // try the next form
    }
  }
  return null;
}

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

/** The full `Set-Cookie`-style string for `document.cookie`: lasts as long as a session. */
export function quizCookie(answers: QuizAnswers, secure: boolean): string {
  return `${COOKIES.quiz}=${serializeQuizAnswers(answers)}; Path=/; Max-Age=${SESSION_TTL_SECONDS}; SameSite=Lax${secure ? "; Secure" : ""}`;
}
