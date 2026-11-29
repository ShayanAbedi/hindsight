"use client";

import { createContext, useContext } from "react";

/**
 * The guess: the opener asks how many trades the person thinks they made, and
 * a later slide answers. The player keeps the choice for one playthrough and
 * hands it to slides through this context.
 */
export interface GuessState {
  /** Index of the choice the person tapped, or null when they have not tapped one. */
  choice: number | null;
  choose: (index: number) => void;
}

const GuessContext = createContext<GuessState>({ choice: null, choose: () => {} });

export const GuessProvider = GuessContext.Provider;

export function useGuess(): GuessState {
  return useContext(GuessContext);
}

/**
 * Classes for a control a slide wants tapped: it sits above the player's tap
 * surface, so a tap on it is its own and never moves the story on. No ancestor
 * inside the slide may carry a transform, an opacity or a z-index of its own.
 */
export const ABOVE_TAP_SURFACE = "relative z-[15]";
