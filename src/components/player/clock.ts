/**
 * The one clock behind the recap player. Progress bars, count-ups, reveals and
 * ticker tape all read `elapsed` from this state, so pausing it pauses all of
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
  /** Milliseconds each slide stays on screen. */
  durations: readonly number[];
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
  | { type: "reset"; durations: readonly number[] };

export function createClock(durations: readonly number[]): ClockState {
  return { durations, index: 0, elapsed: 0, pausedBy: [], finished: durations.length === 0 };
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

const at = (state: ClockState, index: number): ClockState => ({ ...state, index, elapsed: 0, finished: false });

const finish = (state: ClockState): ClockState => {
  const last = state.durations.length - 1;
  return { ...state, index: last, elapsed: state.durations[last] ?? 0, finished: true };
};

const withoutReason = (state: ClockState, reason: PauseReason) => state.pausedBy.filter((r) => r !== reason);

export function clockReducer(state: ClockState, event: ClockEvent): ClockState {
  if (event.type === "reset") return { ...createClock(event.durations), pausedBy: state.pausedBy };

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
      return state.index < count - 1 ? at(state, state.index + 1) : finish(state);
    case "prev":
      if (state.finished) return at(state, count - 1);
      return at(state, Math.max(0, state.index - 1));
    case "goto":
      return at(state, Math.min(count - 1, Math.max(0, Math.trunc(event.index))));
    case "restart":
      return at(state, 0);
  }
}
