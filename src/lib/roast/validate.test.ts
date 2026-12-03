import { describe, expect, it } from "vitest";
import type { RecapStats } from "@/lib/contracts";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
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

// The sample trader bought on 3 of the 5 worst days (Nov 5 among them), sold on none and sat out 2.
describe("validateRoast: a claim about the worst days has to be true", () => {
  it.each([
    "You bought on 3 of the 5 worst days. The Knife Catcher does not rest.",
    "Three of the five worst days and you were buying. Restraint is for other people.",
    "You sat out 2 of the 5 worst days, which counts as restraint around here.",
    "You never sold on the worst days. Not once, not even a little.",
    "Bought NVDA on the worst day of the year, for good measure.",
  ])("accepts %s", (text) => {
    expect(validateRoast(text, input)).toEqual({ ok: true, text });
  });

  it.each([
    ["sat out all, but bought on three", "You also sat out the 5 worst days, which may be the most disciplined thing on this recap."],
    ["bought on all, but only three", "You bought on all five of the worst days. Nerves of something."],
    ["the wrong count", "You sat out 3 of the 5 worst days, which counts as restraint around here."],
    ["sold, but never did", "You sold on the worst days, every time, like clockwork."],
    ["sold on Nov 5, but bought", "You sold on the worst day of the year and called it a plan."],
    ["never bought, but did", "You never bought on the worst days. Sensible, almost boring."],
    ["no claim that can be checked", "The 5 worst days came and went, and so did your attention span."],
  ])("rejects %s", (_kind, text) => {
    const check = validateRoast(text, input);
    expect(check.ok).toBe(false);
    expect(!check.ok && check.reason).toMatch(/worst day/);
  });

  it("checks the claim against the person it is about", () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { roast: _holderRoast, ...holderStats } = SAMPLE_HOLDER;
    const holder = buildRoastInput(holderStats as RecapStats);
    const satOut = "You sat out all 5 worst days. Doing nothing, done properly.";
    expect(validateRoast(satOut, holder)).toEqual({ ok: true, text: satOut });
    expect(validateRoast("You bought on the worst days. Doing something, at least.", holder).ok).toBe(false);
  });
});

describe("validateRoast: a month or weekday has to be one the model was given", () => {
  it("accepts the month the stats name", () => {
    const text = "November was your month, with 41 trades. The rest of the year was a warm-up.";
    expect(validateRoast(text, input)).toEqual({ ok: true, text });
  });

  it.each([
    ["a month that is not in the stats", "February was your busiest month, with 41 trades. Winter hours."],
    ["a weekday, which the model is never given", "You trade like every day is Monday. 212 times."],
  ])("rejects %s", (_kind, text) => {
    const check = validateRoast(text, input);
    expect(check.ok).toBe(false);
    expect(!check.ok && check.reason).toMatch(/not in the stats/);
  });
});
