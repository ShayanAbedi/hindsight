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

/**
 * Checks model output before it reaches a slide: one or two short lines,
 * nothing about losses, advice, predictions, money or a person, no name-like
 * words, and no number the model was not given.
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

  const allowed = numbersIn(input);
  for (const match of text.matchAll(/\d+(?:[.,]\d+)?/g)) {
    if (!allowed.has(match[0].replace(",", ""))) return { ok: false, reason: `invented number ${match[0]}` };
  }
  return { ok: true, text };
}
