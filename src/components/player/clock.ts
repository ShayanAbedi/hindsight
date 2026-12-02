/**
 * The one clock behind the recap player. Progress bars, lead-ins, count-ups
 * and reveals all read `elapsed` from this state, so pausing it pauses all of
 * them together. Pure: the component feeds it animation-frame deltas.
 */

/** Why the clock is paused. Playback resumes only when every reason is lifted. */
export type PauseReason =
  /** Finger or mouse held down on the stage. */
  | "hold"
  /** Space bar or the pause button. */
  | "user"
  /** The tab is in the background. */
  | "hidden"
  /** An embedded player scrolled out of view. */
  | "offscreen";

export interface ClockState {
  /** Milliseconds each slide stays on screen, its lead-in included. */
  durations: readonly number[];
  /**
   * Milliseconds of lead-in at the start of each slide: the short lines shown
   * before the slide's own content (its reveal). Zero for a slide without one.
   */
  leads: readonly number[];
  index: number;
  /** Milliseconds into the current slide. */
  elapsed: number;
  pausedBy: readonly PauseReason[];
  /** The last slide has run out: the end screen is showing. */
  finished: boolean;
}

export type ClockEvent =
  | { type: "tick"; dt: number }
  | { type: "next" }
  | { type: "prev" }
  | { type: "goto"; index: number }
  | { type: "pause"; reason: PauseReason }
  | { type: "resume"; reason: PauseReason }
  | { type: "toggle"; reason: PauseReason }
  | { type: "restart" }
  | { type: "reset"; durations: readonly number[]; leads?: readonly number[] };

/** `leads[i]` is how much of `durations[i]` is lead-in; left out, no slide has one. */
export function createClock(durations: readonly number[], leads: readonly number[] = []): ClockState {
  return {
    durations,
    leads: durations.map((d, i) => Math.min(d, Math.max(0, leads[i] ?? 0))),
    index: 0,
    elapsed: 0,
    pausedBy: [],
    finished: durations.length === 0,
  };
}

/** Milliseconds of lead-in on the slide at `i`. */
export function leadOf(state: ClockState, i = state.index): number {
  return state.leads[i] ?? 0;
}

/** True while the current slide is still in its lead-in. */
export function inLeadIn(state: ClockState): boolean {
  return !state.finished && state.elapsed < leadOf(state);
}

export function isPlaying(state: ClockState): boolean {
  return !state.finished && state.pausedBy.length === 0;
}

/** 0 to 1 for slide `i`: full for slides already seen, empty for those ahead. */
export function slideProgress(state: ClockState, i: number): number {
  if (state.finished || i < state.index) return 1;
  if (i > state.index) return 0;
  const duration = state.durations[i] ?? 0;
  return duration > 0 ? Math.min(1, state.elapsed / duration) : 1;
}

/** The start of a slide: its lead-in plays first. */
const at = (state: ClockState, index: number): ClockState => ({ ...state, index, elapsed: 0, finished: false });

/** A slide with its lead-in already over: where going back and skipping land. */
const atReveal = (state: ClockState, index: number): ClockState => ({ ...state, index, elapsed: leadOf(state, index), finished: false });

const finish = (state: ClockState): ClockState => {
  const last = state.durations.length - 1;
  return { ...state, index: last, elapsed: state.durations[last] ?? 0, finished: true };
};

const withoutReason = (state: ClockState, reason: PauseReason) => state.pausedBy.filter((r) => r !== reason);

export function clockReducer(state: ClockState, event: ClockEvent): ClockState {
  if (event.type === "reset") return { ...createClock(event.durations, event.leads), pausedBy: state.pausedBy };

  switch (event.type) {
    case "pause":
      return state.pausedBy.includes(event.reason) ? state : { ...state, pausedBy: [...state.pausedBy, event.reason] };
    case "resume":
      return state.pausedBy.includes(event.reason) ? { ...state, pausedBy: withoutReason(state, event.reason) } : state;
    case "toggle":
      return state.pausedBy.includes(event.reason)
        ? { ...state, pausedBy: withoutReason(state, event.reason) }
        : { ...state, pausedBy: [...state.pausedBy, event.reason] };
  }

  const count = state.durations.length;
  if (count === 0) return state;

  switch (event.type) {
    case "tick": {
      if (!isPlaying(state) || !(event.dt > 0) || !Number.isFinite(event.dt)) return state;
      const elapsed = state.elapsed + event.dt;
      if (elapsed < state.durations[state.index]) return { ...state, elapsed };
      return state.index < count - 1 ? at(state, state.index + 1) : finish(state);
    }
    case "next":
      if (state.finished) return state;
      // A tap during the lead-in cuts to the reveal; the next tap moves on.
      if (inLeadIn(state)) return atReveal(state, state.index);
      return state.index < count - 1 ? at(state, state.index + 1) : finish(state);
    case "prev":
      // Going back never replays a lead-in: it lands on the reveal.
      if (state.finished) return atReveal(state, count - 1);
      return atReveal(state, Math.max(0, state.index - 1));
    case "goto":
      // A jump (escape to the finale) is a skip, so it lands on the reveal too.
      return atReveal(state, Math.min(count - 1, Math.max(0, Math.trunc(event.index))));
    case "restart":
      return at(state, 0);
  }
}
