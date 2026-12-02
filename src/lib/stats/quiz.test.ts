import { describe, expect, it } from "vitest";
import type { QuizAnswers, RecapInput } from "@/lib/contracts";
import { computeRecap } from "./index";
import { account, position, recapInput, txn } from "./builders";
import { withQuizAnswers } from "./quiz";

const base = (over: Partial<RecapInput> = {}) =>
  recapInput({
    positions: [position("SPCX", 1500)],
    transactions: [
      txn("BUY", "NVDA", "2026-11-05T15:00:00Z"),
      txn("BUY", "SPCX", "2026-06-12T14:00:00Z"),
      txn("SELL", "SPCX", "2026-06-15T14:00:00Z"),
      txn("BUY", "ANT", "2026-11-19T15:00:00Z"),
      txn("SELL", "ANT", "2026-11-20T15:00:00Z"),
    ],
    ...over,
  });

const answers: QuizAnswers = {
  "spcx-listing": "bought",
  "nov5-selloff": "held",
  "ant-listing": "not-watching",
};

describe("receipts for answers given after the build", () => {
  it("come out the same as when the build had the answers", () => {
    const late = withQuizAnswers(computeRecap(base()), answers);
    expect(late).toEqual(computeRecap(base({ quiz: answers })));
    expect(late.worstDays?.quiz).toEqual({ said: "held", matches: false });
    expect(late.listings?.map((l) => [l.symbol, l.quiz])).toEqual([
      ["SPCX", { said: "bought", matches: true }],
      ["ANT", { said: "not-watching", matches: false }],
    ]);
  });

  it("replace the answer the build had", () => {
    const built = computeRecap(base({ quiz: { "nov5-selloff": "held" } }));
    expect(built.worstDays?.quiz).toEqual({ said: "held", matches: false });
    const late = withQuizAnswers(built, { "nov5-selloff": "bought" });
    expect(late.worstDays?.quiz).toEqual({ said: "bought", matches: true });
    expect(late.nov5?.quiz).toEqual({ said: "bought", matches: true });
  });

  it("leave a moment alone when it has no new answer", () => {
    const built = computeRecap(base({ quiz: { "nov5-selloff": "held" } }));
    const late = withQuizAnswers(built, { "spcx-listing": "sold" });
    expect(late.worstDays?.quiz).toEqual({ said: "held", matches: false });
    expect(late.listings?.[0].quiz).toEqual({ said: "sold", matches: true });
  });

  it("return the same summary when there are no answers", () => {
    const built = computeRecap(base());
    expect(withQuizAnswers(built, null)).toBe(built);
    expect(withQuizAnswers(built, {})).toBe(built);
  });

  it("give no receipt where the data cannot back one", () => {
    // History is still on its way, so "held" cannot be checked.
    const pending = computeRecap(base({ accounts: [account({ initialSyncCompleted: false })] }));
    const late = withQuizAnswers(pending, answers);
    expect(late.nov5?.quiz ?? null).toBeNull();
    expect(late.worstDays?.quiz ?? null).toBeNull();
    expect((late.listings ?? []).every((l) => l.quiz === null)).toBe(true);
  });

  it("leave a summary built before the key existed as it is", () => {
    const built = computeRecap(base({ quiz: { "nov5-selloff": "held" } }));
    const old = { ...built, worstDays: built.worstDays && { ...built.worstDays, quizKey: undefined } };
    expect(withQuizAnswers(old, { "nov5-selloff": "bought" }).worstDays?.quiz).toEqual({ said: "held", matches: false });
  });

  it("do not change the summary they were given", () => {
    const built = computeRecap(base());
    const copy = structuredClone(built);
    withQuizAnswers(built, answers);
    expect(built).toEqual(copy);
  });
});
