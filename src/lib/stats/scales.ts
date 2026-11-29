/**
 * The fixed scales behind the Trader Card and trader age, in one place.
 *
 * Every scale reads only counts, shares, dates and durations from the
 * person's own year: never a dollar amount and never anyone else's data, so
 * two cards can be compared line by line and a card never changes because
 * someone else connected (docs/spec.md "The Trader Card").
 *
 * Most lines use a log curve, 99 × ln(1 + x) / ln(1 + full), because the
 * difference between 1 and 10 of something matters more than between 100
 * and 110. `full` is the value that earns 99.
 */
export const CARD_SCALES = {
  activity: {
    /**
     * Trades per covered month that earns 99. Sixty a month is about three
     * every market day, which is day-trader territory; ten a month (a couple
     * a week) lands near the middle, one a month near 17.
     */
    fullAtTradesPerMonth: 60,
    /**
     * Coverage shorter than this many days is treated as this long, so a
     * burst of trades in someone's first week does not read as a full year
     * at that pace.
     */
    minCoveredDays: 30,
  },
  nerve: {
    /** Where everyone starts: neither bought nor sold on a worst day. */
    base: 40,
    /** Added for each of the five worst days with at least one buy (max 5 × 12 = 60). */
    perWorstDayBought: 12,
    /** Taken off for each of the five worst days with at least one sell. A day with both nets to zero. */
    perWorstDaySold: 12,
    /**
     * Added when they sold nothing from Oct 6 to Nov 20 while holding
     * positions (the held-through slide). Holding through the year's
     * correction is the other half of nerve: it is what a holdings-only
     * person can show.
     */
    heldThroughBonus: 35,
  },
  patience: {
    /** A typical hold of this many days earns the hold half its full 99. */
    fullAtHoldDays: 365,
    /**
     * Patience is half how long a sold position was typically held, half the
     * share of the year's buys never sold. Someone who never sold earns the
     * hold half in full.
     */
    holdWeight: 0.5,
  },
  loyalty: {
    /**
     * 99 × sqrt(share). A square root, not a log, because the input is
     * already a share: a third of trades in one ticker is clearly loyal (57),
     * a tenth is not (31), all of them is 99.
     */
    curve: "sqrt",
  },
  range: {
    /**
     * Different tickers traded (or positions held) that earns 99, on
     * 99 × ln(n) / ln(full): one ticker is 0, five is 39, twenty-seven is 80.
     */
    fullAtTickers: 60,
  },
  income: {
    /** Dividend payouts a year that earns 99: weekly. Quarterly from one payer is 40, monthly 64. */
    fullAtPaymentsPerYear: 52,
    /**
     * Coverage shorter than this many days is treated as this long when
     * turning payouts into a yearly rate, so one early payout does not read
     * as a monthly habit.
     */
    minCoveredDays: 91,
  },
} as const;

/**
 * Trader age: a joke number from 18 to 80, built up from 50 by how the
 * person trades. Younger for frequent trading, short holds and options;
 * older for no trades, long holds, funds and dividends. Each term is a
 * plain fact the slide can name.
 */
export const TRADER_AGE = {
  base: 50,
  min: 18,
  max: 80,
  /** Up to this many years younger for trading often, on the activity curve. */
  activityYears: 26,
  /** Years older for a year with no trades at all. */
  noTradesYears: 15,
  /** A typical hold under this many days... */
  shortHoldUnderDays: 7,
  /** ...makes them this many years younger. */
  shortHoldYears: 6,
  /** A typical hold over this many days... */
  longHoldOverDays: 90,
  /** ...makes them this many years older. */
  longHoldYears: 8,
  /** Up to this many years younger, in proportion to the share of trades in options. */
  optionsYears: 15,
  /** Up to this many years older, in proportion to the share of holdings value in funds. */
  fundsYears: 12,
  /** This many dividend payouts or more... */
  dividendPayouts: 4,
  /** ...make them this many years older. */
  dividendYears: 5,
} as const;

/** The guess on the opener. */
export const GUESS = {
  /** Every wrong choice is at least this many times larger, or smaller, than the true count. */
  minRatio: 1.8,
  /** Multipliers for the wrong choices, by where the true count sits (0 = lowest). */
  ladders: [
    [1, 2.5, 5],
    [0.4, 1, 2.5],
    [0.2, 0.45, 1],
  ],
} as const;

/** Thresholds for awards: each needs a big enough fact to feel like a prize. */
export const AWARDS = {
  /** Fastest Exit: a round trip closed within this many days. */
  fastestExitMaxDays: 7,
  /** Most Returned To: at least this many round trips in one ticker. */
  mostReturnedMinTrips: 3,
  /** Longest Silence: at least this many days without a trade. */
  longestSilenceMinDays: 14,
  /** On a Roll: at least this many market days in a row with a trade. */
  longestRunMinDays: 5,
  /** Steady Payer: dividends in at least this many months. */
  steadyPayerMinMonths: 6,
  /** At most this many are shown. */
  max: 3,
} as const;

/** The clock slide. */
export const CLOCK = {
  /** The slide applies from this many trades. */
  minTrades: 10,
  /** Hours are shown only when at least this many trades carry a time of day. */
  minTimedTrades: 10,
} as const;
