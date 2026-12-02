import { describe, expect, it } from "vitest";
import { ARCHETYPE_NAMES, QUIZ_MOMENTS, type QuizAnswers, type QuizChoice } from "@/lib/contracts";
import { GUESS_LINES, guessArchetype, parseQuizAnswers, quizCookie, serializeQuizAnswers } from "./guess";

/** Answers in quiz order: spcx-listing, nov5-selloff, ant-listing. */
function a(...choices: QuizChoice[]): QuizAnswers {
  const [s, n5, an] = choices;
  return { "spcx-listing": s, "nov5-selloff": n5, "ant-listing": an };
}

describe("the quiz", () => {
  it("asks only about the three moments a slide can print a receipt for", () => {
    expect(QUIZ_MOMENTS).toEqual(["spcx-listing", "nov5-selloff", "ant-listing"]);
  });
});

describe("guessArchetype", () => {
  it.each([
    ["bought both listings", a("bought", "held", "bought"), "ipo-tourist"],
    ["listings beat the dip", a("bought", "bought", "bought"), "ipo-tourist"],
    ["traded every moment", a("bought", "sold", "sold"), "human-algo"],
    ["bought the worst day", a("held", "bought", "held"), "knife-catcher"],
    ["bought the worst day and sold a listing", a("sold", "bought", "held"), "knife-catcher"],
    ["buying and selling", a("bought", "sold", "not-watching"), "scalper"],
    ["one listing buy", a("bought", "held", "not-watching"), "ipo-tourist"],
    ["held through everything", a("held", "held", "held"), "diamond-hands"],
    ["sold into cash", a("sold", "sold", "held"), "dry-powder"],
    ["wasn't watching", a("not-watching", "not-watching", "not-watching"), "dca-bot"],
    ["held or away", a("held", "not-watching", "held"), "diamond-hands"],
    ["mostly away", a("not-watching", "held", "not-watching"), "retail-flow"],
    ["one sale", a("held", "sold", "not-watching"), "retail-flow"],
  ] as const)("%s", (_label, answers, expected) => {
    expect(guessArchetype(answers)).toBe(expected);
  });

  it("falls back to retail-flow with no answers", () => {
    expect(guessArchetype({})).toBe("retail-flow");
  });

  it("only guesses real archetypes, never full-port, each with a line", () => {
    const choices: QuizChoice[] = ["bought", "sold", "held", "not-watching"];
    const seen = new Set<string>();
    for (const s of choices) for (const n5 of choices) for (const an of choices) seen.add(guessArchetype(a(s, n5, an)));
    for (const id of seen) {
      expect(id).not.toBe("full-port");
      expect(ARCHETYPE_NAMES).toHaveProperty(id);
      expect(GUESS_LINES[id as keyof typeof GUESS_LINES]).toBeTruthy();
    }
    expect(seen.size).toBeGreaterThanOrEqual(7);
  });
});

describe("quiz cookie", () => {
  const answers = a("bought", "sold", "not-watching");

  it("round-trips encoded and decoded values", () => {
    const value = serializeQuizAnswers(answers);
    expect(value).not.toMatch(/[",;{}]/);
    expect(parseQuizAnswers(value)).toEqual(answers);
    expect(parseQuizAnswers(decodeURIComponent(value))).toEqual(answers);
  });

  it("drops unknown moments and choices", () => {
    expect(parseQuizAnswers(JSON.stringify({ "spcx-listing": "yolo", "mar-low": "bought", hacked: "bought", "nov5-selloff": "held" }))).toEqual({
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
