import type { LookId } from "@/lib/look";
import type { Piece } from "@/lib/piece";
import type { Archetype, RecapRank, RecapSummary, TraderCard } from "./summary";

/**
 * The Share Card: the only thing a public share link exposes. Counts,
 * percentages, tickers and the archetype by default; dollar figures only when
 * the person opted in. One card per session, updated in place.
 */
export interface ShareCard {
  id: string;
  createdAt: string;
  updatedAt: string;
  mode: RecapSummary["mode"];
  archetype: Archetype;
  roast: string;
  /** "since Mar 3" when coverage is under six months, otherwise null. */
  coverageLabel: string | null;
  trades: number | null;
  /** Up to three: most-traded tickers, or largest holdings in holdings mode. */
  tickers: string[];
  /** 0-11, null in holdings mode. */
  busiestMonth: number | null;
  /** Twelve monthly trade counts for the card's background strip; null in holdings mode. */
  monthlyTrades: number[] | null;
  positions: number | null;
  /** The finished Trader Card. Scores and their facts only, never a dollar amount. */
  card?: TraderCard;
  traderAge?: number;
  rank?: RecapRank | null;
  /** LEGACY, removed with the first build's story. */
  piece?: Piece;
  /** The look the card was made in; cards without one are drawn in the default look. */
  look?: LookId;
  /** Present only when the person opted in to showing dollar amounts. */
  dollars: {
    currency: string;
    biggestBuy: { symbol: string; amount: number } | null;
    dividendsTotal: number | null;
  } | null;
}

/** Card content before it is stored. */
export type ShareCardDraft = Omit<ShareCard, "id" | "createdAt" | "updatedAt">;

export type ShareImageSize = "story" | "square" | "og";

export const SHARE_IMAGE_DIMENSIONS: Record<ShareImageSize, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
  og: { width: 1200, height: 630 },
};
