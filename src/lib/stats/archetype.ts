import { ARCHETYPE_NAMES, ARCHETYPE_ORDER, type Archetype, type ArchetypeId } from "@/lib/contracts";
import { ARCHETYPE_THRESHOLDS as T } from "./thresholds";

/** The numbers the archetype rules read. Computed once by the engine. */
export interface ArchetypeFacts {
  mode: "trades" | "holdings";
  trades: number;
  buys: number;
  sells: number;
  soldToOpenTrades: number;
  boughtToOpenTrades: number;
  boughtListingOnDayOne: boolean;
  windowBuys: number;
  /** The knife windows' share of covered weekdays, 0..1. */
  windowExpectedShare: number;
  closingSells: number;
  quickSells: number;
  topTicker: { symbol: string; trades: number } | null;
  tickers: number;
  recurringBuys: number;
  dividendMonths: number;
  cashPct: number | null;
  coverageStart: string;
}

type Rule = (f: ArchetypeFacts) => boolean;

const share = (part: number, whole: number) => (whole > 0 ? part / whole : 0);

/** One rule per archetype, mirroring docs/spec.md "Archetypes". */
export const ARCHETYPE_RULES: Record<ArchetypeId, Rule> = {
  "theta-gang": (f) => f.trades >= T.minTradesForMix && share(f.soldToOpenTrades, f.trades) > T.thetaSoldToOpenShare,
  "lotto-desk": (f) => f.trades >= T.minTradesForMix && share(f.boughtToOpenTrades, f.trades) > T.lottoBoughtToOpenShare,
  "ipo-tourist": (f) => f.boughtListingOnDayOne,
  "knife-catcher": (f) =>
    f.windowBuys >= T.knifeMinWindowBuys &&
    share(f.windowBuys, f.buys) >= Math.max(T.knifeMinShare, T.knifeMultipleOfExpected * f.windowExpectedShare),
  "human-algo": (f) => f.trades >= T.humanAlgoTrades,
  scalper: (f) => f.closingSells >= T.scalperMinSells && share(f.quickSells, f.closingSells) > T.scalperShare,
  "full-port": (f) => f.trades >= T.fullPortMinTrades && !!f.topTicker && share(f.topTicker.trades, f.trades) >= T.fullPortShare,
  "human-etf": (f) => f.tickers >= T.humanEtfTickers,
  "dca-bot": (f) => f.trades > 0 && share(f.recurringBuys, f.trades) > T.dcaShare,
  "dividend-aristocrat": (f) => f.dividendMonths >= T.aristocratMonths && f.trades <= T.aristocratMaxTrades,
  "dry-powder": (f) => f.cashPct != null && f.cashPct > T.dryPowderCashPct,
  "new-listing": (f) => f.coverageStart > T.newListingAfter,
  "diamond-hands": (f) => f.mode === "holdings" || f.sells === 0,
  "retail-flow": () => true,
};

/** First match in `ARCHETYPE_ORDER` wins. */
export function pickArchetype(f: ArchetypeFacts): Archetype {
  const id = ARCHETYPE_ORDER.find((a) => ARCHETYPE_RULES[a](f)) ?? "retail-flow";
  if (id === "full-port" && f.topTicker) {
    return { id, name: `${ARCHETYPE_NAMES[id]}: ${f.topTicker.symbol}`, ticker: f.topTicker.symbol };
  }
  return { id, name: ARCHETYPE_NAMES[id], ticker: null };
}
