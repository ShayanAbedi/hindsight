"use client";

import { createContext, useContext } from "react";

/**
 * The lead-in: two or three short lines shown one at a time before a slide's
 * own content, to set the reveal up. The player owns the timing and hands a
 * look the lines and the clock; the look draws them.
 */

/** How long each lead-in line stays on screen, in ms. */
export const LEAD_LINE_MS = 1100;

/** How long a lead-in of these lines lasts, in ms. */
export function leadInMs(lines: readonly string[]): number {
  return lines.length * LEAD_LINE_MS;
}

export interface LeadInState {
  lines: readonly string[];
  /** Milliseconds into the slide, lead-in included. The lead-in is over once this reaches `total`. */
  t: number;
  /** ms each line is shown. */
  lineMs: number;
  /** ms the whole lead-in lasts. */
  total: number;
}

/** Null when the slide has no lead-in: outside a player, or under reduced motion. */
const LeadInContext = createContext<LeadInState | null>(null);

export const LeadInProvider = LeadInContext.Provider;

export function useLeadIn(): LeadInState | null {
  return useContext(LeadInContext);
}

export interface LeadInLine {
  text: string;
  /** Its place in the lead-in, from 0. */
  index: number;
  last: boolean;
  /** 0 to 1: the line coming in. */
  enter: number;
  /** 0 to 1: the line going out, to make room for the next line or the reveal. */
  exit: number;
}

const ENTER_MS = 320;
const EXIT_MS = 220;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/** The line on screen `t` ms into the lead-in, or null once the lead-in is over. Pure. */
export function leadInLine(state: LeadInState | null): LeadInLine | null {
  if (!state || state.lines.length === 0 || state.t >= state.total || state.lineMs <= 0) return null;
  const index = Math.min(state.lines.length - 1, Math.max(0, Math.floor(state.t / state.lineMs)));
  const local = Math.max(0, state.t) - index * state.lineMs;
  return {
    text: state.lines[index],
    index,
    last: index === state.lines.length - 1,
    enter: easeOut(clamp(local / ENTER_MS)),
    exit: clamp((local - (state.lineMs - EXIT_MS)) / EXIT_MS),
  };
}
