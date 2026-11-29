import type { Position, QuizAnswers, RecapInput, RecapRank, RecapStats, RecapSummary, Roast, Txn } from "@/lib/contracts";
import { computeRecap } from "@/lib/stats";
import { addDays } from "@/lib/stats/dates";
import { account, cash, position, txn, weekdays, type TxnOpts } from "@/lib/stats/builders";

export type DemoPersona = "trader" | "holder";

/**
 * Two synthetic people for demo mode. Each is a `RecapInput` generated from a
 * fixed seed and run through the real stats engine, so the demo shows exactly
 * what a real recap of that data would. Nothing is random at call time.
 */

/** Small seeded PRNG (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AS_OF = "2026-11-27";

/** Rough share prices, so amounts look plausible. */
const PRICE: Record<string, number> = {
  NVDA: 175, AMD: 160, TSLA: 330, AAPL: 230, MSFT: 480, META: 690, PLTR: 140, AMZN: 220,
  GOOGL: 250, COIN: 290, SOFI: 24, HOOD: 110, SPCX: 175, ANT: 92, VOO: 600, QQQ: 560,
};

function makeTrader(): RecapInput {
  const rand = rng(20261105);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  let n = 0;
  const tx: Txn[] = [];
  const at = (day: string, hourUtc: number) => `${day}T${String(hourUtc).padStart(2, "0")}:${String(Math.floor(rand() * 60)).padStart(2, "0")}:00Z`;
  const add = (type: string, symbol: string | null, date: string, opts: TxnOpts = {}) => {
    n += 1;
    tx.push(txn(type, symbol, date, { id: `demo-t-${n}`, ...opts }));
  };
  const shares = (symbol: string, type: "BUY" | "SELL", date: string, units?: number) => {
    const u = units ?? 1 + Math.floor(rand() * 12);
    const price = Math.round(PRICE[symbol] * (0.85 + rand() * 0.3) * 100) / 100;
    add(type, symbol, date, { units: u, price, fee: 0 });
  };

  // Ordinary weeks: a buy on about a quarter of trading days, NVDA-heavy; more than half are sold again within days.
  const pool = ["NVDA", "NVDA", "NVDA", "AMD", "AMD", "TSLA", "AAPL", "MSFT", "META", "PLTR", "AMZN", "GOOGL", "COIN", "SOFI", "HOOD"];
  const tradingDays = weekdays("2026-01-05", "2026-11-25");
  tradingDays.forEach((day, i) => {
    if (rand() > 0.25) return;
    const symbol = pick(pool);
    const units = 1 + Math.floor(rand() * 12);
    shares(symbol, "BUY", at(day, 14 + Math.floor(rand() * 6)), units);
    if (rand() < 0.6) {
      const later = tradingDays[Math.min(tradingDays.length - 1, i + 1 + Math.floor(rand() * 6))];
      shares(symbol, "SELL", at(later, 14 + Math.floor(rand() * 6)), units);
    }
  });

  // The March low: bought the dip.
  for (const s of ["NVDA", "AMD", "META"]) shares(s, "BUY", at("2026-03-30", 19));
  shares("NVDA", "BUY", at("2026-03-31", 14));

  // SPCX on listing day, a quick flip, then back in.
  shares("SPCX", "BUY", at("2026-06-12", 15), 20);
  shares("SPCX", "SELL", at("2026-06-15", 15), 10);
  shares("SPCX", "BUY", at("2026-06-22", 16), 8);

  // Nov 5: buying while everything fell (one fill after hours, 8:40 pm New York).
  for (const s of ["NVDA", "AMD", "NVDA", "TSLA"]) shares(s, "BUY", at("2026-11-05", 17));
  shares("NVDA", "BUY", "2026-11-06T01:40:00Z");

  // ANT on day one, and a big NVDA buy on Nov 20.
  shares("ANT", "BUY", at("2026-11-19", 15), 30);
  shares("NVDA", "BUY", at("2026-11-20", 20), 70);

  // Nov 23: took some off the table.
  shares("NVDA", "SELL", at("2026-11-23", 15), 25);
  shares("ANT", "SELL", at("2026-11-23", 16), 10);

  // VOO on autopilot, the first trading day of each month (date-only rows from the brokerage).
  for (const day of ["2026-01-02", "2026-02-02", "2026-03-02", "2026-04-01", "2026-05-01", "2026-06-01", "2026-07-01", "2026-08-03", "2026-09-01", "2026-10-01", "2026-11-02"]) {
    add("BUY", "VOO", day, { kind: "etf", units: 0.5, price: PRICE.VOO, fee: 0 });
  }

  // Short-dated NVDA and TSLA calls, opened and closed within days.
  const fridays = weekdays("2026-02-02", "2026-11-20").filter((d) => new Date(`${d}T00:00:00Z`).getUTCDay() === 5);
  for (const friday of fridays.filter(() => rand() < 0.35)) {
    const underlying = rand() < 0.7 ? "NVDA" : "TSLA";
    const option = { optionType: (rand() < 0.8 ? "CALL" : "PUT") as "CALL" | "PUT", expiration: friday, strike: Math.round(PRICE[underlying] * 1.05) };
    const monday = addDays(friday, -4);
    const wednesday = addDays(friday, -2);
    const premium = Math.round((0.5 + rand() * 3) * 100) / 100;
    add("BUY_TO_OPEN", underlying, at(monday, 15), { option, units: 1 + Math.floor(rand() * 3), price: premium, fee: 0.65 });
    if (rand() < 0.6) add("SELL_TO_CLOSE", underlying, at(wednesday, 19), { option, units: 1, price: premium * 1.4, fee: 0.65 });
    else add("OPTIONEXPIRATION", underlying, friday, { option, units: 1, price: 0, amount: 0 });
  }

  // Three quick SOFI flips in September, each sold the next day.
  for (const day of ["2026-09-14", "2026-09-21", "2026-09-28"]) {
    shares("SOFI", "BUY", at(day, 15), 40);
    shares("SOFI", "SELL", at(addDays(day, 1), 15), 40);
  }

  // Dividends, a reinvestment, an account fee, and cash movements the engine ignores.
  for (const [symbol, dates, amount] of [
    ["VOO", ["2026-03-27", "2026-06-29", "2026-09-28"], 21.4],
    ["AAPL", ["2026-02-12", "2026-05-14", "2026-08-13", "2026-11-12"], 3.12],
    ["MSFT", ["2026-03-12", "2026-06-11", "2026-09-10"], 6.64],
  ] as const) {
    for (const d of dates) add("DIVIDEND", symbol, d, { units: null, price: null, amount });
  }
  add("REI", "VOO", "2026-09-29", { kind: "etf", units: 0.03, price: PRICE.VOO, amount: 21.4 });
  add("FEE", null, "2026-07-31", { units: null, price: null, amount: -4.99 });
  for (const d of ["2026-01-15", "2026-04-15", "2026-07-15", "2026-10-15"]) add("CONTRIBUTION", null, d, { units: null, price: null, amount: 2500 });

  const positions: Position[] = [
    position("NVDA", 21800),
    position("VOO", 12900, { kind: "etf" }),
    position("SPCX", 3300),
    position("ANT", 1840),
    position("AMD", 2950),
    position("TSLA", 2200),
    position("PLTR", 1400),
    position("AAPL", 1150),
    position("MSFT", 960),
    position("META", 690),
  ];

  const quiz: QuizAnswers = {
    "mar-low": "bought",
    "spcx-listing": "bought",
    "nov5-selloff": "held",
    "ant-listing": "bought",
    "nov23-rebound": "bought",
  };

  return {
    year: 2026,
    asOf: AS_OF,
    accounts: [account({ id: "demo-trader", firstTransactionDate: "2021-03-15", lastSyncedDate: AS_OF, cash: [cash(1850)] })],
    positions: positions.map((p) => ({ ...p, accountId: "demo-trader" })),
    transactions: tx.map((t) => ({ ...t, accountId: "demo-trader" })),
    quiz,
  };
}

function makeHolder(): RecapInput {
  return {
    year: 2026,
    asOf: AS_OF,
    accounts: [account({ id: "demo-holder", firstTransactionDate: "2019-09-03", lastSyncedDate: AS_OF, cash: [cash(1520)] })],
    positions: [position("VOO", 48600, { kind: "etf", accountId: "demo-holder", units: 81 })],
    transactions: ["2026-03-27", "2026-06-29", "2026-09-28"].map((d, i) =>
      txn("DIVIDEND", "VOO", d, { id: `demo-h-${i + 1}`, accountId: "demo-holder", kind: "etf", units: null, price: null, amount: 141.8 }),
    ),
    quiz: null,
  };
}

const ROASTS: Record<DemoPersona, string> = {
  trader:
    "Bought SPCX on day one, bought ANT on day one, and bought the worst day of the year for good measure. You don't trade the market, you RSVP to it.",
  holder: "One ticker, zero trades, zero panic. The market threw a correction and you did not even look up.",
};

/**
 * A fixed sample rank so the demo shows the rank line. The demo is never
 * counted in real ranking: these numbers are made up, and only the score
 * they name comes from the demo's own card (its highest line).
 */
const SAMPLE_RANK: Record<DemoPersona, { number: number; of: number; topPct: NonNullable<RecapRank["standout"]>["topPct"] }> = {
  trader: { number: 7, of: 212, topPct: 10 },
  holder: { number: 8, of: 212, topPct: 5 },
};

function sampleRank(persona: DemoPersona, stats: RecapStats): RecapRank {
  const { number, of, topPct } = SAMPLE_RANK[persona];
  const best = stats.card?.lines.reduce((a, b) => (b.score > a.score ? b : a)) ?? null;
  return { number, of, standout: best ? { score: best.id, topPct } : null };
}

/** The synthetic input behind a demo person, for tests and screen recordings. */
export function getDemoInput(persona: DemoPersona): RecapInput {
  return persona === "holder" ? makeHolder() : makeTrader();
}

const cache = new Map<DemoPersona, RecapSummary>();

/**
 * SEAM (owned by the stats area). Returns a synthetic person's summary for
 * demo mode, computed by the real engine from a seeded input.
 */
export function getDemoSummary(persona: DemoPersona): RecapSummary {
  const hit = cache.get(persona);
  if (hit) return structuredClone(hit);
  const roast: Roast = { text: ROASTS[persona], source: "template" };
  const stats = computeRecap(getDemoInput(persona));
  const summary: RecapSummary = { ...stats, roast, rank: sampleRank(persona, stats) };
  cache.set(persona, summary);
  return structuredClone(summary);
}
