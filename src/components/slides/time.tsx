"use client";

import { createContext, useContext } from "react";

/**
 * The current slide's reading of the player clock. Every moving part of a
 * slide derives its state from `t`, so it freezes when the clock pauses.
 */
export interface SlideTime {
  /** Milliseconds into this slide. */
  t: number;
  /** `prefers-reduced-motion: reduce`: show end states, move nothing. */
  reduced: boolean;
  /** How long this slide stays on screen, in ms. */
  duration: number;
}

/** Outside a player (a static render) every slide shows its final state. */
const SlideTimeContext = createContext<SlideTime>({ t: Number.MAX_SAFE_INTEGER, reduced: true, duration: 1 });

export const SlideTimeProvider = SlideTimeContext.Provider;

export function useSlideTime(): SlideTime {
  return useContext(SlideTimeContext);
}

/** Cubic ease-out. */
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/** 0 to 1, eased, for an animation that starts `at` ms into the slide and lasts `dur` ms. */
export function phase(time: SlideTime, at: number, dur: number): number {
  if (time.reduced) return 1;
  if (dur <= 0) return time.t >= at ? 1 : 0;
  return easeOut(Math.min(1, Math.max(0, (time.t - at) / dur)));
}

export function usePhase(at = 0, dur = 500): number {
  return phase(useSlideTime(), at, dur);
}
