import type { LookId } from "@/lib/look";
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
  /** The look the card was made in; cards without one are drawn in the default look. */
  look?: LookId;
  /** Which of the look's card designs the public image is drawn in; cards without one use "plate". */
  design?: ShareDesign;
  /** The colours the public image is drawn in; cards without one use "paper". */
  palette?: SharePalette;
  /** A name the person typed so a friend knows whose card this is. Optional, public, never taken from the brokerage. */
  name?: string;
  /** Present only when the person opted in to showing dollar amounts. */
  dollars: {
    currency: string;
    biggestBuy: { symbol: string; amount: number } | null;
    dividendsTotal: number | null;
  } | null;
}

/** The share image designs. Any design can be drawn in any palette. */
export const SHARE_DESIGNS = ["plate", "poster", "index", "slip"] as const;
export type ShareDesign = (typeof SHARE_DESIGNS)[number];
export const DEFAULT_SHARE_DESIGN: ShareDesign = "plate";
export const SHARE_DESIGN_NAMES: Record<ShareDesign, string> = { plate: "Plate", poster: "Poster", index: "Index", slip: "Slip" };

/** The share image palettes. */
export const SHARE_PALETTES = ["paper", "ink", "blue", "moss", "ochre"] as const;
export type SharePalette = (typeof SHARE_PALETTES)[number];
export const DEFAULT_SHARE_PALETTE: SharePalette = "paper";
export const SHARE_PALETTE_NAMES: Record<SharePalette, string> = { paper: "Paper", ink: "Ink", blue: "Blue", moss: "Moss", ochre: "Ochre" };

/** Longest name a person can put on their card. */
export const SHARE_NAME_MAX = 20;

/** Card content before it is stored. */
export type ShareCardDraft = Omit<ShareCard, "id" | "createdAt" | "updatedAt">;

export type ShareImageSize = "story" | "square" | "og";

export const SHARE_IMAGE_DIMENSIONS: Record<ShareImageSize, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
  og: { width: 1200, height: 630 },
};
