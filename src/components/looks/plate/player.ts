import type { ComponentType } from "react";
import type { SlideId } from "@/lib/contracts";
import type { SlideProps } from "@/components/slides/types";
import type { LookPlayer, LookSlideDef } from "../types";
import { PlateChrome } from "./Chrome";
import { Finale } from "./Finale";
import { HeldThrough, Listings, WorstDays } from "./SlidesDays";
import { Autopilot, BiggestBuy, CouldntQuit, Dividends, Fees, Nov23, Nov5, TopTickers, YearPicture } from "./SlidesLegacy";
import { Allocation, Holdings, Lookthrough, Opener } from "./SlidesOpen";
import { Awards, Clock, Halves, TraderAge } from "./SlidesShape";
import { HoldingTime, Options, TickerRace, TopTicker, TradeCount } from "./SlidesTrades";

const slide = (label: string, duration: number, Component: ComponentType<SlideProps>): LookSlideDef => ({ label, duration, Component });

/** Every slide: its name for screen readers, its time on screen in ms, and its drawing. */
const slides: Record<SlideId, LookSlideDef> = {
  // The opener stays long enough to read the question and tap a guess; with no tap the story moves on.
  opener: slide("Opener", 8000, Opener),
  holdings: slide("Holdings", 7500, Holdings),
  "etf-lookthrough": slide("One ticker, many companies", 7000, Lookthrough),
  allocation: slide("Allocation", 6000, Allocation),
  "trade-count": slide("Trades", 8500, TradeCount),
  "ticker-race": slide("Your top tickers, month by month", 9000, TickerRace),
  "top-ticker": slide("Your most traded ticker", 7500, TopTicker),
  "holding-time": slide("Holding time", 7500, HoldingTime),
  options: slide("Options", 7000, Options),
  "worst-days": slide("The five worst days", 8500, WorstDays),
  listings: slide("New listings", 8000, Listings),
  "held-through": slide("Held through", 7500, HeldThrough),
  clock: slide("Your week", 6500, Clock),
  halves: slide("Two halves", 7000, Halves),
  awards: slide("Prizes", 7500, Awards),
  "trader-age": slide("Trader age", 7000, TraderAge),
  finale: slide("Your Trader Card", 10000, Finale),

  // LEGACY: listed only by summaries from before the new story.
  "year-picture": slide("Your year in trade days", 8000, YearPicture),
  "top-tickers": slide("Top tickers", 8000, TopTickers),
  "couldnt-quit": slide("Couldn't quit", 6000, CouldntQuit),
  "biggest-buy": slide("Biggest buy", 6000, BiggestBuy),
  nov5: slide("November 5", 7500, Nov5),
  nov23: slide("November 23", 7500, Nov23),
  autopilot: slide("Autopilot", 6000, Autopilot),
  dividends: slide("Dividends", 7000, Dividends),
  fees: slide("Fees", 6000, Fees),
};

/** The Plate Index look's part of the player: every slide and the chrome. */
export const platePlayer: LookPlayer = { slides, Chrome: PlateChrome };
