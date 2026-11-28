import { describe, expect, it } from "vitest";
import type { RecapStats } from "@/lib/contracts";
import { SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import { buildRoastInput } from "./input";
import { validateRoast } from "./validate";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { roast: _roast, ...stats } = SAMPLE_TRADER;
const input = buildRoastInput(stats as RecapStats);

describe("validateRoast", () => {
  it.each([
    "Seven buys on the worst day of the year. Somewhere a falling knife is filing a restraining order.",
    "212 trades and 68 of them were NVDA. That is not a portfolio, that is a fan club.",
    "Your busiest month was November, with 41 trades. The Knife Catcher does not rest.",
    "82% calls. You do not trade options, you make wishes on them.",
  ])("accepts %s", (text) => {
    expect(validateRoast(text, input)).toEqual({ ok: true, text });
  });

  it("trims quotes and whitespace", () => {
    expect(validateRoast('  "You flipped AMD in a day. Commitment is a strong word."  ', input)).toEqual({
      ok: true,
      text: "You flipped AMD in a day. Commitment is a strong word.",
    });
  });

  it.each([
    ["too short", "Nice."],
    ["too long", "You traded. ".repeat(30)],
    ["losses", "You lost more on NVDA than most people spend on rent."],
    ["losses", "Bag holding SPCX since June, bold."],
    ["performance", "Your gains in November were something else."],
    ["advice", "You should probably diversify beyond NVDA."],
    ["advice", "Consider holding for longer than a day."],
    ["prediction", "NVDA will go to the moon and you know it."],
    ["prediction", "Next year you will trade even more."],
    ["money", "You dropped $12,480 on NVDA in one go."],
    ["money", "Twelve grand on one ticker, bold."],
    ["brokerage", "Robinhood should send you a fruit basket."],
    ["person", "Jensen would personally thank you for 68 NVDA trades."],
    ["title-case name", "Even Gary from accounting traded less than you."],
    ["invented number", "You made 500 trades in November alone, wow."],
    ["unknown ticker", "You traded NVDA like it was GME in a past life."],
    ["formatting", "**Knife Catcher**: you bought the worst day."],
    ["link", "Check www.example.com for your 212 trades."],
  ])("rejects %s: %s", (_kind, text) => {
    expect(validateRoast(text, input).ok).toBe(false);
  });
});
