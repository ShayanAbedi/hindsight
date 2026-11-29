import {
  SLIDE_ORDER,
  SLIDE_SECTION,
  type BigDaySection,
  type Coverage,
  type InstrumentKind,
  type MarketMoment,
  type QuizChoice,
  type QuizReceipt,
  type RecapSummary,
  type SlideId,
} from "@/lib/contracts";

/** Copy and number formatting shared by every slide. Pure, so it is tested on its own. */

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "2026-11-05" -> "Nov 5". Parsed by hand so no timezone can shift the day. */
export function shortDate(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTHS_SHORT[m - 1]} ${d}`;
}

export function monthName(index: number, style: "short" | "long" = "long"): string {
  return (style === "short" ? MONTHS_SHORT : MONTHS_LONG)[index] ?? "";
}

/** The coverage rule (ADR 0004): "your 2026", or "since Aug 4" when coverage is under six months. */
export function periodLabel(coverage: Coverage): string {
  return coverage.showSince ? `since ${shortDate(coverage.start)}` : "your 2026";
}

export function formatCount(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Words up to twelve, digits after. */
export function numberWord(n: number): string {
  return Number.isInteger(n) && n >= 0 && n < WORDS.length ? WORDS[n] : formatCount(n);
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function plural(n: number, one: string, many = `${one}s`): string {
  return n === 1 ? one : many;
}

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

/**
 * A private figure in the person's dominant currency. Whole units from 1,000
 * up, cents below. The code is returned separately so the slide can label it.
 */
export function formatMoney(amount: number, currency: string | null): { text: string; code: string | null } {
  const digits = Math.abs(amount) >= 1000 ? 0 : 2;
  const plain = amount.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (!currency) return { text: plain, code: null };
  try {
    const text = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(amount);
    return { text, code: currency };
  } catch {
    return { text: plain, code: currency };
  }
}

/**
 * Font size in cqw for a one-line numeral or ticker, shrinking long strings so
 * they fit `budget` cqw of width. Heavy display digits run about 0.72em wide.
 */
export function fitSize(text: string, max: number, budget = 86): number {
  return Math.min(max, budget / (Math.max(1, text.length) * 0.72));
}

// --- Quiz receipts -------------------------------------------------------

const SAID: Record<QuizChoice, string> = {
  bought: "You said you bought.",
  sold: "You said you sold.",
  held: "You said you held.",
  "not-watching": "You said you weren't watching.",
};

export interface ActualDay {
  action: BigDaySection["action"];
  /** Omitted when only the direction is known (listing day). */
  buys?: number;
  sells?: number;
}

const things = (n: number) => `${numberWord(n)} ${plural(n, "thing")}`;

/** "You said you held. You bought three things." */
export function receipt(quiz: QuizReceipt, day: ActualDay): { said: string; did: string; matches: boolean } {
  const { action, buys, sells } = day;
  let did: string;
  switch (action) {
    case "nothing":
      did =
        quiz.said === "held"
          ? "You really did. Not one trade."
          : quiz.said === "not-watching"
            ? "Your account agrees. Not one trade."
            : "You didn't trade at all. Even better.";
      break;
    case "bought":
      if (quiz.said === "bought") did = buys == null ? "You did." : `You did. ${capitalise(numberWord(buys))} ${plural(buys, "buy")}.`;
      else did = buys == null ? "You bought." : `You bought ${things(buys)}.`;
      break;
    case "sold":
      if (quiz.said === "sold") did = sells == null ? "You did." : `You did. ${capitalise(numberWord(sells))} ${plural(sells, "sell")}.`;
      else did = sells == null ? "You sold." : `You sold ${things(sells)}.`;
      break;
    case "both":
      did = buys == null || sells == null ? "You bought and sold." : `You bought ${things(buys)} and sold ${numberWord(sells)}.`;
      break;
  }
  return { said: SAID[quiz.said], did, matches: quiz.matches };
}

/** The unit under a big-day numeral: "buys", "sell", "trades". */
export function bigDayVerb(day: Pick<BigDaySection, "action" | "buys" | "sells">): string {
  if (day.action === "bought") return plural(day.buys, "buy");
  if (day.action === "sold") return plural(day.sells, "sell");
  return "trades";
}

// --- Market facts --------------------------------------------------------

/**
 * What a slide may print about a moment: always its date, and its title and
 * fact only once the row is verified against daily closes (ADR 0006).
 */
export function momentText(moment: MarketMoment): { date: string; endDate: string | null; title: string | null; fact: string | null } {
  return {
    date: shortDate(moment.date),
    endDate: moment.endDate ? shortDate(moment.endDate) : null,
    title: moment.verified ? moment.title : null,
    fact: moment.verified ? moment.fact : null,
  };
}

// --- Slide list ----------------------------------------------------------

/**
 * The slides to play: the summary's list with unknown ids, repeats and
 * slides whose section is missing dropped, always opening on "opener" and
 * closing on "finale". A malformed summary loses a slide rather than crashing.
 */
export function playableSlides(summary: RecapSummary): SlideId[] {
  const seen = new Set<SlideId>();
  for (const id of summary.slides) {
    if (!(SLIDE_ORDER as readonly string[]).includes(id) || seen.has(id)) continue;
    const section = SLIDE_SECTION[id];
    if (section && summary[section] == null) continue;
    seen.add(id);
  }
  seen.delete("opener");
  seen.delete("finale");
  return ["opener", ...seen, "finale"];
}

/** How a kind of holding is named in copy, singular and plural. */
export const KIND_LABEL: Record<InstrumentKind | "cash", { one: string; many: string }> = {
  stock: { one: "stock", many: "stocks" },
  etf: { one: "ETF", many: "ETFs" },
  option: { one: "option", many: "options" },
  crypto: { one: "crypto", many: "crypto" },
  fund: { one: "fund", many: "funds" },
  other: { one: "other", many: "other" },
  cash: { one: "cash", many: "cash" },
};
