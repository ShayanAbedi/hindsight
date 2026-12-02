import type { ComponentType } from "react";
import type { SlideId } from "@/lib/contracts";
import type { SlideProps } from "@/components/slides/types";
import type { LookPlayer, LookSlideDef } from "../types";
import { PlateChrome } from "./Chrome";
import { LEAD_INS } from "./leadins";
import { Finale } from "./Finale";
import { HeldThrough, Listings, WorstDays } from "./SlidesDays";
import { Allocation, Holdings, Lookthrough, Opener } from "./SlidesOpen";
import { Awards, Clock, Halves, TraderAge } from "./SlidesShape";
import { HoldingTime, Options, TickerRace, TopTicker, TradeCount } from "./SlidesTrades";

/** A slide and its lead-in (`./leadins`), keyed by the same id. */
const slide = (id: SlideId, label: string, duration: number, Component: ComponentType<SlideProps>): LookSlideDef => ({ label, duration, leadIn: LEAD_INS[id], Component });

/**
 * Every slide: its name for screen readers, the ms its content stays on
 * screen, and its drawing. The lead-in plays first and adds to that time,
 * about a second a line, so the content's time is kept to what it takes to
 * read once the last part has arrived.
 */
const slides: Record<SlideId, LookSlideDef> = {
  // The opener stays long enough to read the question and tap a guess; with no tap the story moves on.
  opener: slide("opener", "Opener", 7500, Opener),
  holdings: slide("holdings", "Holdings", 7000, Holdings),
  "etf-lookthrough": slide("etf-lookthrough", "One ticker, many companies", 6500, Lookthrough),
  allocation: slide("allocation", "Allocation", 5500, Allocation),
  "trade-count": slide("trade-count", "Trades", 8000, TradeCount),
  "ticker-race": slide("ticker-race", "Your top tickers, month by month", 8500, TickerRace),
  "top-ticker": slide("top-ticker", "Your most traded ticker", 7000, TopTicker),
  "holding-time": slide("holding-time", "Holding time", 7000, HoldingTime),
  options: slide("options", "Options", 6500, Options),
  "worst-days": slide("worst-days", "The five worst days", 8000, WorstDays),
  listings: slide("listings", "New listings", 7500, Listings),
  "held-through": slide("held-through", "Held through", 7000, HeldThrough),
  clock: slide("clock", "Your week", 6000, Clock),
  halves: slide("halves", "Two halves", 6500, Halves),
  awards: slide("awards", "Prizes", 7000, Awards),
  "trader-age": slide("trader-age", "Trader age", 6500, TraderAge),
  finale: slide("finale", "Your Trader Card", 9500, Finale),
};

/** The Plate Index look's part of the player: every slide and the chrome. */
export const platePlayer: LookPlayer = { slides, Chrome: PlateChrome };
