import type { ComponentType } from "react";
import type { SlideId } from "@/lib/contracts";
import { SLIDES } from "@/components/slides";
import type { SlideProps } from "@/components/slides/types";
import type { LookPlayer, LookSlideDef } from "../types";
import { Chrome } from "./Chrome";
import * as S from "./slides";

/** Every slide in the After Hours design. Time on screen and labels match the default slides. */
const COMPONENTS: Record<SlideId, ComponentType<SlideProps>> = {
  opener: S.Opener,
  holdings: S.Holdings,
  "etf-lookthrough": S.Lookthrough,
  allocation: S.Allocation,
  "trade-count": S.TradeCount,
  "year-picture": S.YearPicture,
  "top-tickers": S.TopTickers,
  "couldnt-quit": S.CouldntQuit,
  "biggest-buy": S.BiggestBuy,
  options: S.Options,
  nov5: S.Nov5,
  nov23: S.Nov23,
  listings: S.Listings,
  autopilot: S.Autopilot,
  "held-through": S.HeldThrough,
  dividends: S.Dividends,
  fees: S.Fees,
  finale: S.Finale,
};

const slides = Object.fromEntries(
  (Object.keys(COMPONENTS) as SlideId[]).map((id): [SlideId, LookSlideDef] => [id, { label: SLIDES[id].label, duration: SLIDES[id].duration, Component: COMPONENTS[id] }]),
) as Record<SlideId, LookSlideDef>;

export const afterHoursPlayer: LookPlayer = { slides, Chrome };
