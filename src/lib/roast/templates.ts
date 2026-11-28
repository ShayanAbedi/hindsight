import type { ArchetypeId, RecapStats } from "@/lib/contracts";

/**
 * The fallback roast for every archetype. Teases behaviour only: no losses,
 * no advice, no predictions, no names, no numbers (so they are always true).
 */
const TEMPLATES: Record<ArchetypeId, string> = {
  "theta-gang": "You sold more options than you bought. Collecting premiums like a landlord who never fixes anything.",
  "lotto-desk": "Most of your trades were options bought to open. Every Friday was a scratch card with extra steps.",
  "ipo-tourist": "You showed up on listing day like it was a concert. Front row, no ticket stub, no regrets.",
  "knife-catcher": "When the market dropped, you went shopping. Somewhere a falling knife is filing a restraining order.",
  "human-algo": "That many trades is not a hobby, it is a shift. Your thumb deserves overtime pay.",
  scalper: "Most of your sells came within days of the buy. Commitment issues, but make it a strategy.",
  "full-port": "Half your trades went into {ticker}. Other tickers exist, but you would not know.",
  "human-etf": "So many different tickers. You did not pick stocks, you collected them.",
  "dca-bot": "Same buy, same rhythm, all year. Your portfolio runs on a calendar reminder.",
  "dividend-aristocrat": "Barely traded, kept getting paid. You treat the market like a mailbox.",
  "dry-powder": "Mostly cash, all year. The powder is so dry it is basically sand.",
  "new-listing": "You showed up halfway through the year and still found a way to have opinions.",
  "diamond-hands": "No sells. Not on the bad days, not on the good ones. Your sell button is still in its packaging.",
  "retail-flow": "A little buying, a little selling, a lot of refreshing. Peak retail, in the best way.",
};

export function templateLine(stats: Pick<RecapStats, "archetype">): string {
  const line = TEMPLATES[stats.archetype.id] ?? TEMPLATES["retail-flow"];
  return line.replace("{ticker}", stats.archetype.ticker ?? "one ticker");
}

export const TEMPLATE_IDS = Object.keys(TEMPLATES) as ArchetypeId[];
