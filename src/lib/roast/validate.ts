import { numbersIn, tickersIn, type RoastInput } from "./input";

export const ROAST_MIN_CHARS = 20;
export const ROAST_MAX_CHARS = 220;

/** Losses, performance and money talk. */
const LOSSES =
  /\b(lost|los(e|es|ing)|loss(es)?|losers?|red|underwater|bag ?holders?|bag ?holding|wiped|rekt|blew up|drawdowns?|crater(ed)?|tank(ed)?|broke|bankrupt|profits?|gains?|returns?|beat the market|outperform(ed)?|underperform(ed)?|p&l|pnl|net worth)\b/i;
/** Advice and instructions. */
const ADVICE =
  /\b(should(n't)?|ought|you need to|need to|consider|recommend(ed|ation)?|advice|advise|try (buying|selling)|buy the dip|stop (buying|selling|trading)|diversify|rebalance|financial advisor|hire|nfa|dyor)\b/i;
/** Predictions. */
const PREDICTIONS =
  /\b(will (go|rise|fall|crash|moon|pump|dump|drop|soar|double|recover)|going to (go|rise|fall|crash|moon|pump|dump|drop)|next year|2027|predict(ion|s|ed)?|forecast|price target|to the moon|mooning|bound to|guaranteed)\b/i;
/** Money and links. */
const MONEY = /[$€£¥]|\b\d[\d,.]*\s?(k|m|bn|usd|cad|eur|gbp|dollars?|bucks|grand)\b|\b(dollars?|bucks|grand|cash out|paycheck|salary|rent money)\b|https?:|www\./i;
/** Brokerages and well-known people. A backstop: the title-case check below catches most names. */
const NAMES =
  /\b(robinhood|fidelity|schwab|vanguard|webull|e\*?trade|interactive brokers|ibkr|wealthsimple|questrade|moomoo|coinbase|snaptrade|elon|musk|jensen|huang|buffett|munger|powell|trump|biden|cathie|altman|amodei|bezos|zuckerberg|saylor|cramer|pelosi|yellen|dimon|burry|ackman|icahn|dalio|nadella|pichai|lisa su|roaring kitty|keith gill|wsb|wallstreetbets|reddit)\b/i;

const MONTHS = [
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December",
  "Jan", "Feb", "Mar", "Apr", "Jun", "Jul", "Aug", "Sep", "Sept", "Oct", "Nov", "Dec",
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
];
/** Capitalised words allowed mid-sentence; any other is treated as a possible name. */
const ALLOWED_TITLE_CASE = new Set([...MONTHS, "I", "Theta", "Gang", "Lotto", "Desk", "IPO", "Tourist", "Knife", "Catcher", "Human", "Algo", "Scalper", "Full", "Port", "ETF", "DCA", "Bot", "Dividend", "Aristocrat", "Dry", "Powder", "New", "Listing", "Diamond", "Hands", "Retail", "Flow", "The"]);
/** All-caps words allowed besides the input's tickers. */
const ALLOWED_CAPS = new Set(["I", "IPO", "ETF", "ETFS", "DCA", "OK", "S&P", "FOMO", "YOLO"]);

export type RoastCheck = { ok: true; text: string } | { ok: false; reason: string };

const CALENDAR =
  /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)s?\b/g;

/** Months and weekdays named in `text`, as their first three letters. Capitalised only, so "may" the verb is not a month. */
function calendarWords(text: string): Map<string, string> {
  return new Map([...text.matchAll(CALENDAR)].map((m) => [m[1].slice(0, 3).toLowerCase(), m[1]]));
}

const COUNT = "\\d+|zero|none|one|two|three|four|five";
const COUNT_WORDS: Record<string, number> = { zero: 0, none: 0, one: 1, two: 2, three: 3, four: 4, five: 5 };
const toCount = (word: string) => COUNT_WORDS[word.toLowerCase()] ?? Number(word);

const WORST = /\bworst(?:\s+\w+)?\s+(days?)\b/i;
/** "3 of the 5 worst days", "none of the worst days": the count being claimed. */
const COUNT_OF = new RegExp(`\\b(${COUNT})\\s+of\\s+(?:the\\s+|those\\s+|these\\s+|all\\s+)?(?:(?:${COUNT})\\s+)?worst`, "i");
const ONE_DAY = /\b(?:1|one|a single)\s+(?:of\s+the\s+)?worst/i;
const EVERY_DAY = /\b(?:every|each)\s+(?:single\s+)?(?:one\s+of\s+the\s+)?worst/i;
const NEGATED = /n['’]t\b|\b(?:not|never|no|none|without|zero|neither|nor)\b/i;

type DayVerb = "bought" | "sold" | "satOut";
const DAY_VERBS: [DayVerb, RegExp][] = [
  ["satOut", /\b(?:s[ai]t(?:ting)?\s+(?:\w+\s+)?out|skipp?(?:ed|ing)?|stay(?:ed|ing)?\s+(?:out|away)|did nothing|do(?:ing)? nothing|stood (?:still|aside|by)|hands off)\b/i],
  ["bought", /\b(?:bought|buy(?:s|ing)?|buyer|added|loaded up|shopp(?:ed|ing))\b/i],
  ["sold", /\b(?:sold|sell(?:s|ing)?|seller|dumped|bailed)\b/i],
];

/**
 * A roast that mentions the worst days makes a claim the stats can settle, so
 * it is settled here: what it says they did, and on how many of the days, has
 * to be what the stats say. "The worst days" with no count means all of them;
 * "the worst day" alone means Nov 5. A mention that makes no claim this can
 * read is turned down too: the fallback is a line that is known to be true.
 * Returns what is wrong, or null.
 */
function worstDaysProblem(text: string, input: RoastInput): string | null {
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (!WORST.test(sentence)) continue;
    const clause = sentence.split(/[,;:]|\s[–—-]\s|\s(?:and|but|while|then|yet)\s/i).find((c) => WORST.test(c)) ?? sentence;
    const has = (scope: string) => DAY_VERBS.filter(([, verb]) => verb.test(scope)).map(([name]) => name);
    // The verb may sit in the next clause: "Three of the five worst days and you were buying."
    const scope = has(clause).length > 0 ? clause : sentence;
    const verbs = has(scope);
    if (verbs.length === 0) return "an unclear claim about the worst days";

    const plural = /days/i.test(WORST.exec(scope)?.[1] ?? "");
    const of = COUNT_OF.exec(scope);
    const claim: number | "all" | "nov5" = of ? toCount(of[1]) : EVERY_DAY.test(scope) || plural ? "all" : ONE_DAY.test(scope) ? 1 : "nov5";
    // "none of the worst days" is a count of zero, not a negation of one.
    const negated = NEGATED.test(scope) && !(of && toCount(of[1]) === 0);

    for (const verb of verbs) {
      if (claim === "nov5") {
        const did = input.worstDayNov5?.did;
        if (!did) return "a claim about a worst day the stats do not cover";
        const holds = verb === "satOut" ? did === "nothing" : did === verb || did === "both";
        if (holds === negated) return `the worst day: says ${negated ? "not " : ""}${verb}, the stats say ${did}`;
        continue;
      }
      const days = input.worstDays;
      if (!days) return "a claim about worst days the stats do not cover";
      const known = days.days.filter((d) => d.did !== "before their data starts").length;
      const actual = days[verb];
      if (claim === "all") {
        if (negated ? actual !== 0 : known === 0 || actual !== known) return `the worst days: says ${negated ? "never" : "all"} ${verb}, the stats say ${actual} of ${known}`;
      } else if (negated || actual !== claim) {
        return `the worst days: says ${claim} ${verb}, the stats say ${actual}`;
      }
    }
  }
  return null;
}

/**
 * Checks model output before it reaches a slide: one or two short lines,
 * nothing about losses, advice, predictions, money or a person, no name-like
 * words, no number, month or weekday the model was not given, and nothing
 * about the worst days that the stats do not bear out.
 */
export function validateRoast(raw: string, input: RoastInput): RoastCheck {
  const text = raw.trim().replace(/^["“']+|["”']+$/g, "").replace(/\s+/g, " ").trim();
  if (text.length < ROAST_MIN_CHARS) return { ok: false, reason: "too short" };
  if (text.length > ROAST_MAX_CHARS) return { ok: false, reason: "too long" };
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length > 3) return { ok: false, reason: "too many sentences" };
  if (/[\n#*_`<>{}[\]|]/.test(raw.trim())) return { ok: false, reason: "formatting" };
  if (LOSSES.test(text)) return { ok: false, reason: "mentions losses or performance" };
  if (ADVICE.test(text)) return { ok: false, reason: "gives advice" };
  if (PREDICTIONS.test(text)) return { ok: false, reason: "makes a prediction" };
  if (MONEY.test(text)) return { ok: false, reason: "mentions money or a link" };
  if (NAMES.test(text)) return { ok: false, reason: "names a person or brokerage" };

  const tickers = tickersIn(input);
  for (const sentence of sentences) {
    const words = sentence.match(/[A-Za-z][A-Za-z&'’.-]*/g) ?? [];
    for (let i = 0; i < words.length; i++) {
      const word = words[i].replace(/['’.-]+$/, "").replace(/['’]s$/, "");
      if (/^[A-Z&]{2,}$/.test(word) || word === "S&P") {
        if (!tickers.has(word) && !ALLOWED_CAPS.has(word)) return { ok: false, reason: `unknown ticker ${word}` };
      } else if (i > 0 && /^[A-Z][a-z]/.test(word) && !ALLOWED_TITLE_CASE.has(word)) {
        return { ok: false, reason: `possible name ${word}` };
      }
    }
  }

  const given = calendarWords(JSON.stringify(input));
  for (const [key, word] of calendarWords(text)) {
    if (!given.has(key)) return { ok: false, reason: `${word} is not in the stats` };
  }

  const worstDays = worstDaysProblem(text, input);
  if (worstDays) return { ok: false, reason: worstDays };

  const allowed = numbersIn(input);
  for (const match of text.matchAll(/\d+(?:[.,]\d+)?/g)) {
    if (!allowed.has(match[0].replace(",", ""))) return { ok: false, reason: `invented number ${match[0]}` };
  }
  return { ok: true, text };
}
