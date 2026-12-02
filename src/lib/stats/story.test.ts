import { describe, expect, it } from "vitest";
import { validateSummary, type RecapInput, type RecapStats, type Txn } from "@/lib/contracts";
import { computeRecap } from "./index";
import { account, cash, position, recapInput, txn } from "./builders";

function run(input: RecapInput): RecapStats {
  const stats = computeRecap(input);
  expect(validateSummary(stats)).toEqual([]);
  return stats;
}

/** Ids from the first build that no longer exist; a summary must never list them. */
const LEGACY: string[] = ["year-picture", "top-tickers", "couldnt-quit", "biggest-buy", "nov5", "nov23", "autopilot", "dividends", "fees"];
const at = (day: string, hour = 15) => `${day}T${String(hour).padStart(2, "0")}:30:00Z`;
const buy = (s: string, d: string, units = 1, hour?: number) => txn("BUY", s, at(d, hour), { units });
const sell = (s: string, d: string, units = 1, hour?: number) => txn("SELL", s, at(d, hour), { units });

/** A small but complete trading year. */
const year: Txn[] = [
  buy("NVDA", "2026-01-05", 10),
  buy("AMD", "2026-01-06"),
  buy("NVDA", "2026-01-07", 5),
  sell("AMD", "2026-01-08"), // AMD held 2 days
  buy("TSLA", "2026-02-02"),
  sell("NVDA", "2026-02-09", 10), // the Jan 5 lot, 35 days
  buy("NVDA", "2026-03-02", 4, 19),
  buy("AAPL", "2026-06-05", 2), // a worst day
  sell("NVDA", "2026-06-05", 5), // a worst day: both
  buy("MSFT", "2026-07-06", 3, 20),
  buy("NVDA", "2026-07-07", 1, 20),
  buy("NVDA", "2026-07-08", 1, 20),
  buy("NVDA", "2026-07-09", 1, 20),
  buy("NVDA", "2026-07-10", 1, 20),
  buy("NVDA", "2026-11-05", 2), // a worst day
  sell("TSLA", "2026-11-20"), // a worst day; TSLA held Feb 2 - Nov 20
];

describe("a small complete trading year", () => {
  const stats = run(
    recapInput({
      positions: [position("NVDA", 5000), position("AAPL", 400), position("MSFT", 1500)],
      transactions: year,
      quiz: { "nov5-selloff": "sold" },
    }),
  );

  it("lists only the new story, never a legacy slide", () => {
    for (const id of LEGACY) expect(stats.slides).not.toContain(id);
    expect(stats.slides).toEqual([
      "opener",
      "holdings",
      "trade-count",
      "ticker-race",
      "top-ticker",
      "holding-time",
      "worst-days",
      "clock",
      "halves",
      "awards",
      "trader-age",
      "finale",
    ]);
    // Legacy sections the new slides still read are computed.
    expect(stats.yearPicture).not.toBeNull();
    expect(stats.topTickers).not.toBeNull();
  });

  it("the guess holds the true count", () => {
    expect(stats.guess!.options[stats.guess!.answerIndex]).toBe(16);
  });

  it("streaks: the longest run of market days and the longest silence between trades", () => {
    expect(stats.streaks).toEqual({
      longestRun: { days: 5, start: "2026-07-06", end: "2026-07-10" },
      longestSilence: { days: 117, start: "2026-07-11", end: "2026-11-04" },
    });
  });

  it("ticker race: top five by trades, cumulative by month", () => {
    const race = stats.tickerRace!;
    expect(race.symbols).toEqual(["NVDA", "AMD", "TSLA", "AAPL", "MSFT"]);
    expect(race.cumulative).toHaveLength(12);
    expect(race.cumulative[0]).toEqual([2, 2, 0, 0, 0]);
    expect(race.cumulative[1]).toEqual([3, 2, 1, 0, 0]);
    expect(race.cumulative[10]).toEqual([10, 2, 2, 1, 1]);
    expect(race.cumulative[11]).toEqual(race.cumulative[10]);
  });

  it("top ticker: one ticker's year", () => {
    expect(stats.topTicker).toEqual({
      symbol: "NVDA",
      trades: 10,
      sharePct: 63,
      buys: 8,
      sells: 2,
      firstTrade: "2026-01-05",
      lastTrade: "2026-11-05",
      roundTrips: 2,
      longestGapDays: 117,
    });
  });

  it("holding time: FIFO round trips, fastest exit, longest hold, share still held", () => {
    expect(stats.holdingTime).toEqual({
      // Holds: AMD 2, NVDA 35 (Jan 5 lot), NVDA 149 (Jan 7 lot, sold Jun 5), TSLA 291; the lower median.
      typicalHoldDays: 35,
      closedRoundTrips: 4,
      fastestExit: { symbol: "AMD", days: 2 },
      // Longer than any lot still held at the end of coverage (NVDA from Mar 2: 270 days).
      longestHold: { symbol: "TSLA", days: 291 },
      // 12 buys; still held: NVDA Mar 2, Jul 7-10, Nov 5, AAPL, MSFT = 8.
      stillHeldPct: 67,
    });
  });

  it("worst days: the five worst, each marked, with the Nov 5 receipt", () => {
    expect(stats.worstDays).toEqual({
      days: [
        { date: "2026-11-05", movePct: -4.4, action: "bought" },
        { date: "2026-11-20", movePct: -3.7, action: "sold" },
        { date: "2026-06-05", movePct: -2.6, action: "both" },
        { date: "2026-01-20", movePct: -2.1, action: "nothing" },
        { date: "2026-11-19", movePct: -2, action: "nothing" },
      ],
      bought: 2,
      sold: 2,
      satOut: 2,
      asOf: "2026-11-27",
      quiz: { said: "sold", matches: false },
      quizKey: { bought: true, sold: false, held: false, "not-watching": false },
    });
  });

  it("clock: busiest weekday and New York hour", () => {
    const clock = stats.clock!;
    expect(clock.weekdays.reduce((a, b) => a + b, 0)).toBe(16);
    // Mondays: Jan 5, Feb 2, Feb 9, Mar 2, Jul 6.
    expect(clock.weekdays[0]).toBe(5);
    expect(clock.busiestWeekday).toBe(0);
    expect(clock.hours).toHaveLength(24);
    // 15:30 UTC is 10:30 in New York in winter and 11:30 in summer; 20:30 UTC in July is 16:30.
    expect(clock.hours!.reduce((a, b) => a + b, 0)).toBe(16);
    expect(clock.hours![10]).toBe(8);
    expect(clock.hours![16]).toBe(5);
    expect(clock.busiestHour).toBe(10);
  });

  it("halves: first against second", () => {
    expect(stats.halves).toEqual({
      first: { trades: 9, tradeDays: 8, tickers: 4 },
      second: { trades: 7, tradeDays: 7, tickers: 3 },
      newInSecond: 1,
    });
  });

  it("awards: one to three from their own year", () => {
    expect(stats.awards).toEqual([
      { id: "fastest-exit", title: "Fastest Exit", detail: "AMD, sold 2 days after buying" },
      { id: "longest-silence", title: "Longest Silence", detail: "117 days without a trade, from Jul 11 to Nov 4" },
      { id: "on-a-roll", title: "On a Roll", detail: "5 market days in a row with a trade" },
    ]);
  });

  it("trader age with its reasons", () => {
    expect(stats.traderAge!.age).toBeGreaterThanOrEqual(18);
    expect(stats.traderAge!.age).toBeLessThanOrEqual(80);
    expect(stats.traderAge!.basis[0]).toBe("16 trades");
  });

  it("card lines name the trades-mode slides", () => {
    expect(stats.card!.lines.map((l) => [l.id, l.slide])).toEqual([
      ["activity", "trade-count"],
      ["nerve", "worst-days"],
      ["patience", "holding-time"],
      ["loyalty", "top-ticker"],
      ["range", "ticker-race"],
      ["income", "holdings"],
    ]);
    expect(stats.card!.lines.map((l) => l.note)).toEqual([
      "16 trades on 15 days",
      "bought on 2 of the 5 worst days",
      "typical hold: 35 days",
      "63% of trades in NVDA",
      "5 tickers",
      "no dividends in 2026",
    ]);
  });
});

describe("when sections apply", () => {
  it("a single ticker: no race, and the range line falls to the finale", () => {
    const stats = run(recapInput({ transactions: [buy("NVDA", "2026-02-02"), sell("NVDA", "2026-02-03")] }));
    expect(stats.tickerRace).toBeNull();
    expect(stats.topTicker?.symbol).toBe("NVDA");
    expect(stats.card!.lines.find((l) => l.id === "range")?.slide).toBe("finale");
  });

  it("fewer than ten trades: no clock", () => {
    expect(run(recapInput({ transactions: [buy("A", "2026-02-02"), buy("B", "2026-02-03")] })).clock).toBeNull();
  });

  it("date-only trades: a clock without hours", () => {
    const tx = Array.from({ length: 12 }, (_, i) => txn("BUY", "VOO", `2026-0${1 + (i % 9)}-1${i % 5}`));
    const stats = run(recapInput({ transactions: tx }));
    expect(stats.clock?.hours).toBeNull();
    expect(stats.clock?.busiestHour).toBeNull();
  });

  it("trades only in one half: no halves", () => {
    expect(run(recapInput({ transactions: [buy("A", "2026-02-02"), buy("B", "2026-03-03")] })).halves).toBeNull();
  });

  it("coverage starting after June: no halves, and worst days before coverage are no-data", () => {
    const stats = run(
      recapInput({
        accounts: [account({ firstTransactionDate: "2026-08-03" })],
        positions: [position("NVDA", 1000)],
        transactions: [buy("NVDA", "2026-08-03"), buy("NVDA", "2026-11-05"), buy("AMD", "2026-11-06")],
      }),
    );
    expect(stats.halves).toBeNull();
    expect(stats.worstDays!.days.map((d) => d.action)).toEqual(["bought", "nothing", "no-data", "no-data", "nothing"]);
    expect(stats.worstDays).toMatchObject({ bought: 1, sold: 0, satOut: 2 });
  });

  it("coverage starting after every worst day: no worst-days slide", () => {
    const stats = run(
      recapInput({ accounts: [account({ firstTransactionDate: "2026-11-23" })], transactions: [buy("NVDA", "2026-11-23")] }),
    );
    expect(stats.worstDays).toBeNull();
  });

  it("history incomplete: no worst days, no silence, no holding time, no absence awards", () => {
    const stats = run(
      recapInput({
        accounts: [account({ initialSyncCompleted: false })],
        positions: [position("NVDA", 1000)],
        transactions: [buy("NVDA", "2026-02-02"), buy("NVDA", "2026-05-04")],
      }),
    );
    expect(stats.worstDays).toBeNull();
    expect(stats.streaks?.longestSilence).toBeNull();
    expect(stats.holdingTime).toBeNull();
    expect(stats.awards?.some((a) => a.id === "never-sold" || a.id === "longest-silence") ?? false).toBe(false);
  });

  it("an account without history also makes history incomplete", () => {
    const stats = run(
      recapInput({
        accounts: [account(), account({ id: "acct-2", historyUnavailable: true })],
        transactions: [buy("NVDA", "2026-11-05")],
      }),
    );
    expect(stats.worstDays).toBeNull();
  });

  it("a holdings recap with complete history sat out every worst day", () => {
    const stats = run(recapInput({ accounts: [account({ cash: [cash(100)] })], positions: [position("VOO", 9900, { kind: "etf" })] }));
    expect(stats.worstDays).toMatchObject({ bought: 0, sold: 0, satOut: 5, quiz: null });
    expect(stats.worstDays!.days.every((d) => d.action === "nothing")).toBe(true);
    expect(stats.slides).toEqual(["opener", "holdings", "etf-lookthrough", "allocation", "worst-days", "held-through", "awards", "trader-age", "finale"]);
    expect(stats.awards).toEqual([
      { id: "never-sold", title: "Never Sold", detail: "Zero sells in 2026" },
      { id: "one-and-done", title: "One and Done", detail: "One position: VOO" },
    ]);
    expect(stats.guess).toBeNull();
    expect(stats.streaks).toBeNull();
  });

  it("the quiz receipt for Nov 5 needs an answer", () => {
    const stats = run(recapInput({ transactions: [buy("NVDA", "2026-11-05")] }));
    expect(stats.worstDays?.quiz).toBeNull();
    const answered = run(recapInput({ transactions: [buy("NVDA", "2026-11-05")], quiz: { "nov5-selloff": "bought" } }));
    expect(answered.worstDays?.quiz).toEqual({ said: "bought", matches: true });
  });

  it("an after-hours fill counts on its New York day", () => {
    // 01:40 UTC on Nov 6 is 8:40 pm on Nov 5 in New York.
    const stats = run(recapInput({ transactions: [txn("BUY", "NVDA", "2026-11-06T01:40:00Z")] }));
    expect(stats.worstDays!.days[0]).toEqual({ date: "2026-11-05", movePct: -4.4, action: "bought" });
    expect(stats.clock).toBeNull();
  });

  it("a weekend between trades does not break a run", () => {
    const days = ["2026-03-04", "2026-03-05", "2026-03-06", "2026-03-09", "2026-03-10"];
    const stats = run(recapInput({ transactions: days.map((d) => buy("A", d)) }));
    expect(stats.streaks?.longestRun).toEqual({ days: 5, start: "2026-03-04", end: "2026-03-10" });
  });

  it("a market holiday between trades does not break a run", () => {
    // Apr 3 was Good Friday.
    const days = ["2026-04-01", "2026-04-02", "2026-04-06"];
    const stats = run(recapInput({ transactions: days.map((d) => buy("A", d)) }));
    expect(stats.streaks?.longestRun?.days).toBe(3);
  });

  it("never sold: an award only with complete history", () => {
    const stats = run(recapInput({ positions: [position("A", 100)], transactions: [buy("A", "2026-02-02"), buy("A", "2026-03-02")] }));
    expect(stats.awards?.map((a) => a.id)).toContain("never-sold");
    expect(stats.awards?.find((a) => a.id === "never-sold")?.detail).toBe("2 buys, zero sells");
  });

  it("awards never mention a dollar amount", () => {
    const stats = run(
      recapInput({
        positions: [position("A", 100)],
        transactions: [buy("A", "2026-02-02"), sell("A", "2026-02-03"), buy("A", "2026-02-04"), sell("A", "2026-02-05"), buy("A", "2026-02-06"), sell("A", "2026-02-09")],
      }),
    );
    expect(stats.awards?.length).toBeGreaterThan(0);
    for (const a of stats.awards!) expect(`${a.title} ${a.detail}`).not.toMatch(/\$|USD/);
    expect(stats.awards?.find((a) => a.id === "most-returned")?.detail).toBe("A, 3 round trips");
  });
});
