"use client";

import type { ComponentType } from "react";
import type { ArchetypeId, RecapSummary, SlideId } from "@/lib/contracts";
import type { Accent } from "@/lib/theme";
import type { SlideProps } from "./types";
import { Nov23, Nov5 } from "./BigDay";
import { Finale } from "./Finale";
import { TradeCount } from "./TradeCount";
import { Opener } from "./Opener";
import { Holdings } from "./Holdings";
import { Lookthrough } from "./Lookthrough";
import { Allocation } from "./Allocation";
import { YearPicture } from "./YearPicture";
import { TopTickers } from "./TopTickers";
import { Autopilot, BiggestBuy, CouldntQuit, Dividends, Fees, Options } from "./Activity";
import { HeldThrough, Listings } from "./Moments";
import { PendingSlide } from "./Pending";

export type { SlideProps } from "./types";

interface SlideDef {
  /** Short name for screen readers. */
  label: string;
  /** ms on screen. */
  duration: number;
  accent: Accent | ((summary: RecapSummary) => Accent);
  Component: ComponentType<SlideProps>;
}

const ARCHETYPE_ACCENT: Record<ArchetypeId, Accent> = {
  "theta-gang": "violet",
  "lotto-desk": "amber",
  "ipo-tourist": "blue",
  "knife-catcher": "red",
  "human-algo": "green",
  scalper: "amber",
  "full-port": "red",
  "human-etf": "blue",
  "dca-bot": "green",
  "dividend-aristocrat": "green",
  "dry-powder": "blue",
  "new-listing": "violet",
  "diamond-hands": "blue",
  "retail-flow": "amber",
};

/** Every slide in `SLIDE_ORDER`, with its accent and time on screen. */
export const SLIDES: Record<SlideId, SlideDef> = {
  opener: { label: "Opener", duration: 4500, accent: "green", Component: Opener },
  holdings: { label: "Holdings", duration: 6500, accent: "blue", Component: Holdings },
  "etf-lookthrough": { label: "One ticker, many companies", duration: 6000, accent: "violet", Component: Lookthrough },
  allocation: { label: "Allocation", duration: 6000, accent: "amber", Component: Allocation },
  "trade-count": { label: "Trades", duration: 6500, accent: "green", Component: TradeCount },
  "year-picture": { label: "Your year in trade days", duration: 8000, accent: "violet", Component: YearPicture },
  "top-tickers": { label: "Top tickers", duration: 8000, accent: "amber", Component: TopTickers },
  "couldnt-quit": { label: "Couldn't quit", duration: 6000, accent: "red", Component: CouldntQuit },
  "biggest-buy": { label: "Biggest buy", duration: 6000, accent: "green", Component: BiggestBuy },
  options: { label: "Options", duration: 7000, accent: "violet", Component: Options },
  nov5: { label: "November 5", duration: 7500, accent: "red", Component: Nov5 },
  nov23: { label: "November 23", duration: 7500, accent: "green", Component: Nov23 },
  listings: { label: "New listings", duration: 8000, accent: "blue", Component: Listings },
  autopilot: { label: "Autopilot", duration: 6000, accent: "amber", Component: Autopilot },
  "held-through": { label: "Held through", duration: 6500, accent: "blue", Component: HeldThrough },
  dividends: { label: "Dividends", duration: 7000, accent: "green", Component: Dividends },
  fees: { label: "Fees", duration: 6000, accent: "red", Component: Fees },
  "ticker-race": { label: "ticker-race", duration: 6500, accent: "blue", Component: PendingSlide },
  "top-ticker": { label: "top-ticker", duration: 6500, accent: "blue", Component: PendingSlide },
  "holding-time": { label: "holding-time", duration: 6500, accent: "blue", Component: PendingSlide },
  "worst-days": { label: "worst-days", duration: 6500, accent: "blue", Component: PendingSlide },
  "clock": { label: "clock", duration: 6500, accent: "blue", Component: PendingSlide },
  "halves": { label: "halves", duration: 6500, accent: "blue", Component: PendingSlide },
  "awards": { label: "awards", duration: 6500, accent: "blue", Component: PendingSlide },
  "trader-age": { label: "trader-age", duration: 6500, accent: "blue", Component: PendingSlide },
  finale: { label: "Your archetype", duration: 9000, accent: (s) => ARCHETYPE_ACCENT[s.archetype.id] ?? "green", Component: Finale },
};

export function slideAccent(id: SlideId, summary: RecapSummary): Accent {
  const { accent } = SLIDES[id];
  return typeof accent === "function" ? accent(summary) : accent;
}
