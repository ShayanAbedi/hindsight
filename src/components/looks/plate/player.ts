import type { ComponentType } from "react";
import type { SlideId } from "@/lib/contracts";
import { SLIDES } from "@/components/slides";
import { PendingSlide } from "@/components/slides/Pending";
import type { SlideProps } from "@/components/slides/types";
import type { LookPlayer, LookSlideDef } from "../types";
import { PlateChrome } from "./Chrome";
import { Finale } from "./Finale";
import { HeldThrough, Listings, Nov23, Nov5 } from "./SlidesDays";
import { Allocation, Holdings, Lookthrough, Opener } from "./SlidesHoldings";
import { Autopilot, BiggestBuy, CouldntQuit, Dividends, Fees, Options, TopTickers, TradeCount, YearPicture } from "./SlidesTrades";

const COMPONENTS: Record<SlideId, ComponentType<SlideProps>> = {
  opener: Opener,
  holdings: Holdings,
  "etf-lookthrough": Lookthrough,
  allocation: Allocation,
  "trade-count": TradeCount,
  "year-picture": YearPicture,
  "top-tickers": TopTickers,
  "couldnt-quit": CouldntQuit,
  "biggest-buy": BiggestBuy,
  options: Options,
  nov5: Nov5,
  nov23: Nov23,
  listings: Listings,
  autopilot: Autopilot,
  "held-through": HeldThrough,
  dividends: Dividends,
  fees: Fees,
  "ticker-race": PendingSlide,
  "top-ticker": PendingSlide,
  "holding-time": PendingSlide,
  "worst-days": PendingSlide,
  "clock": PendingSlide,
  "halves": PendingSlide,
  "awards": PendingSlide,
  "trader-age": PendingSlide,
  finale: Finale,
};

/** Each slide keeps the default look's name and time on screen; only the drawing is this look's own. */
const slides = Object.fromEntries(
  (Object.keys(COMPONENTS) as SlideId[]).map((id): [SlideId, LookSlideDef] => [id, { label: SLIDES[id].label, duration: SLIDES[id].duration, Component: COMPONENTS[id] }]),
) as Record<SlideId, LookSlideDef>;

/** The Plate Index look's part of the player: all eighteen slides and the chrome. */
export const platePlayer: LookPlayer = { slides, Chrome: PlateChrome };
