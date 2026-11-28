/**
 * Every tunable number the stats engine uses, in one place. Archetype
 * triggers follow docs/spec.md ("Archetypes"); the figures the spec leaves
 * open ("outsized", "few", "dominate") are set here and tuned against real
 * and demo data.
 */
export const ARCHETYPE_THRESHOLDS = {
  /** Share-of-trades rules (theta-gang, lotto-desk) need at least this many trades. */
  minTradesForMix: 3,
  /** theta-gang: options sold to open are more than this share of trades. */
  thetaSoldToOpenShare: 0.5,
  /** lotto-desk: options bought to open are more than this share of trades. */
  lottoBoughtToOpenShare: 0.5,
  /** knife-catcher: at least this many buys inside the windows... */
  knifeMinWindowBuys: 3,
  /** ...making up at least this share of all buys... */
  knifeMinShare: 0.25,
  /** ...and at least this multiple of the windows' share of covered weekdays. */
  knifeMultipleOfExpected: 3,
  /** human-algo: this many trades or more. */
  humanAlgoTrades: 200,
  /** scalper: a sell this many calendar days or fewer after the buy is quick. */
  scalperDays: 3,
  /** scalper: needs at least this many closing sells. */
  scalperMinSells: 3,
  /** scalper: quick sells are more than this share of closing sells. */
  scalperShare: 0.5,
  /** full-port: one ticker is at least this share of trades... */
  fullPortShare: 0.5,
  /** ...with at least this many trades. */
  fullPortMinTrades: 4,
  /** human-etf: this many different tickers or more. */
  humanEtfTickers: 30,
  /** dca-bot: recurring buys are more than this share of trades. */
  dcaShare: 0.5,
  /** dividend-aristocrat: dividends in at least this many calendar months... */
  aristocratMonths: 9,
  /** ...and no more than this many trades. */
  aristocratMaxTrades: 12,
  /** dry-powder: cash is more than this percent of holdings value. */
  dryPowderCashPct: 50,
  /** new-listing: coverage starts after this date. */
  newListingAfter: "2026-06-30",
} as const;

/** Windows the knife-catcher rule looks at, inclusive. */
export const KNIFE_WINDOWS: readonly (readonly [string, string])[] = [
  ["2026-03-30", "2026-03-31"],
  ["2026-11-05", "2026-11-20"],
];

/** Recurring-buy detection for the autopilot slide and dca-bot. */
export const AUTOPILOT = {
  /** Distinct buy days of one ticker needed. */
  minBuys: 4,
  /** A cadence matches when at least this share of gaps falls in its band. */
  regularShare: 0.75,
  /** Gap bands in calendar days, inclusive. */
  bands: {
    weekly: [5, 9],
    biweekly: [12, 16],
    monthly: [26, 35],
  },
} as const;

/** Coverage starting after this date is "under six months": copy says "since <date>". */
export const SHOW_SINCE_AFTER = "2026-06-30";

/** Held-through window (the autumn correction), inclusive. */
export const HELD_THROUGH_WINDOW = ["2026-10-06", "2026-11-20"] as const;

/** Currency codes that are crypto, not fiat; trades priced in them stay out of dollar figures. */
export const CRYPTO_CURRENCIES: ReadonlySet<string> = new Set([
  "BTC", "XBT", "ETH", "SOL", "XRP", "LTC", "BCH", "DOGE", "ADA", "DOT", "AVAX", "MATIC", "LINK",
  "USDT", "USDC", "DAI", "BUSD", "PYUSD", "USDP", "TUSD",
]);
