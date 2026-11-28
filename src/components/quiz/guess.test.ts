import { describe, expect, it } from "vitest";
import { ARCHETYPE_NAMES, type QuizAnswers, type QuizChoice } from "@/lib/contracts";
import { GUESS_LINES, guessArchetype, parseQuizAnswers, quizCookie, serializeQuizAnswers } from "./guess";

/** Answers in quiz order: mar-low, spcx-listing, nov5-selloff, ant-listing, nov23-rebound. */
function a(...choices: QuizChoice[]): QuizAnswers {
  const [m, s, n5, an, n23] = choices;
  return { "mar-low": m, "spcx-listing": s, "nov5-selloff": n5, "ant-listing": an, "nov23-rebound": n23 };
}

describe("guessArchetype", () => {
  it.each([
    ["bought both listings", a("held", "bought", "held", "bought", "held"), "ipo-tourist"],
    ["bought both dips", a("bought", "held", "bought", "held", "sold"), "knife-catcher"],
    ["listings beat dips", a("bought", "bought", "bought", "bought", "bought"), "ipo-tourist"],
    ["traded every moment", a("bought", "sold", "sold", "sold", "bought"), "human-algo"],
    ["buying and selling", a("sold", "held", "sold", "not-watching", "bought"), "scalper"],
    ["one listing buy", a("held", "bought", "held", "held", "not-watching"), "ipo-tourist"],
    ["bought the worst day only", a("held", "held", "bought", "held", "held"), "knife-catcher"],
    ["held through everything", a("held", "held", "held", "held", "not-watching"), "diamond-hands"],
    ["sold into cash", a("sold", "held", "sold", "held", "sold"), "dry-powder"],
    ["wasn't watching", a("not-watching", "not-watching", "not-watching", "not-watching", "held"), "dca-bot"],
    ["held or away", a("held", "not-watching", "held", "not-watching", "not-watching"), "diamond-hands"],
    ["mixed", a("sold", "held", "held", "not-watching", "bought"), "retail-flow"],
    ["two quiet buys", a("bought", "held", "held", "held", "bought"), "retail-flow"],
  ] as const)("%s", (_label, answers, expected) => {
    expect(guessArchetype(answers)).toBe(expected);
  });

  it("falls back to retail-flow with no answers", () => {
    expect(guessArchetype({})).toBe("retail-flow");
  });

  it("only guesses real archetypes, never full-port, each with a line", () => {
    const choices: QuizChoice[] = ["bought", "sold", "held", "not-watching"];
    const seen = new Set<string>();
    for (const m of choices)
      for (const s of choices)
        for (const n5 of choices)
          for (const an of choices)
            for (const n23 of choices) seen.add(guessArchetype(a(m, s, n5, an, n23)));
    for (const id of seen) {
      expect(id).not.toBe("full-port");
      expect(ARCHETYPE_NAMES).toHaveProperty(id);
      expect(GUESS_LINES[id as keyof typeof GUESS_LINES]).toBeTruthy();
    }
    expect(seen.size).toBeGreaterThanOrEqual(7);
  });
});

describe("quiz cookie", () => {
  const answers = a("bought", "sold", "held", "not-watching", "bought");

  it("round-trips encoded and decoded values", () => {
    const value = serializeQuizAnswers(answers);
    expect(value).not.toMatch(/[",;{}]/);
    expect(parseQuizAnswers(value)).toEqual(answers);
    expect(parseQuizAnswers(decodeURIComponent(value))).toEqual(answers);
  });

  it("drops unknown moments and choices", () => {
    expect(parseQuizAnswers(JSON.stringify({ "mar-low": "yolo", hacked: "bought", "nov5-selloff": "held" }))).toEqual({
      "nov5-selloff": "held",
    });
  });

  it("returns null for missing, empty or broken values", () => {
    expect(parseQuizAnswers(undefined)).toBeNull();
    expect(parseQuizAnswers("{}")).toBeNull();
    expect(parseQuizAnswers("%E0%A4%A")).toBeNull();
    expect(parseQuizAnswers("not json")).toBeNull();
  });

  it("lasts as long as a session", () => {
    expect(quizCookie(answers, false)).toMatch(/^pr_quiz=.+; Path=\/; Max-Age=604800; SameSite=Lax$/);
  });
});
