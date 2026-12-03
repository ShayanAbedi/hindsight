import { DEFAULT_MUSIC, nextMusicChoice, parseMusicChoice, trackUrl, type MusicChoice } from "./choices";

/**
 * One audio element for the whole tab. Browsers only let sound start from a
 * tap, so nothing plays until `startMusic` or `setMusicChoice` runs inside a
 * click handler. The element is injected so the rules can be tested without
 * a browser.
 */

export interface MusicState {
  choice: MusicChoice;
  /** Sound is actually coming out (the browser confirmed it). */
  playing: boolean;
}

/** The parts of HTMLAudioElement the engine uses. */
export interface AudioLike {
  src: string;
  loop: boolean;
  preload: string;
  currentTime: number;
  play(): Promise<void>;
  pause(): void;
  addEventListener(type: string, listener: () => void): void;
}

export interface MusicEnv {
  createAudio(): AudioLike;
  read(): string | null;
  write(value: string): void;
  /** Calls back when the tab is hidden or shown again. */
  onVisibility(listener: (hidden: boolean) => void): void;
  /** A timer, so a holder that remounts at once does not cut the music. */
  defer(fn: () => void, ms: number): () => void;
}

/** How long after the last holder leaves before the music stops. */
const RELEASE_MS = 250;

export function createMusicEngine(env: MusicEnv) {
  let state: MusicState = { choice: DEFAULT_MUSIC, playing: false };
  const listeners = new Set<() => void>();
  let audio: AudioLike | null = null;
  let loaded: MusicChoice | null = null;
  /** A tap has asked for sound in this tab, so it may resume after the tab was hidden. */
  let started = false;
  /** The browser turned down the last request to play (no tap on the page yet). */
  let refused = false;
  let hidden = false;
  let hydrated = false;
  let holders = 0;
  let cancelStop: (() => void) | null = null;

  const set = (next: Partial<MusicState>) => {
    const merged = { ...state, ...next };
    if (merged.choice === state.choice && merged.playing === state.playing) return;
    state = merged;
    for (const l of listeners) l();
  };

  /** Read the saved choice once, on the client. */
  const hydrate = () => {
    if (hydrated) return;
    hydrated = true;
    let raw: string | null = null;
    try {
      raw = env.read();
    } catch {
      // Storage can be blocked (private mode, in-app browsers): keep the default.
    }
    if (raw !== null) set({ choice: parseMusicChoice(raw) });
  };

  const element = () => {
    if (audio) return audio;
    audio = env.createAudio();
    audio.loop = true;
    audio.preload = "auto";
    audio.addEventListener("playing", () => set({ playing: true }));
    for (const type of ["pause", "ended", "error"]) audio.addEventListener(type, () => set({ playing: false }));
    env.onVisibility((isHidden) => {
      hidden = isHidden;
      if (isHidden) audio?.pause();
      else if (started) play();
    });
    return audio;
  };

  const play = () => {
    if (state.choice === "off" || hidden) {
      audio?.pause();
      return;
    }
    const el = element();
    if (loaded !== state.choice) {
      el.src = trackUrl(state.choice);
      loaded = state.choice;
    }
    // A browser that refuses (no tap yet, or a blocked in-app browser) leaves the music off; nothing else breaks.
    refused = false;
    el.play().catch(() => {
      refused = true;
      set({ playing: false });
    });
  };

  const stop = () => {
    started = false;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
  };

  const choose = (choice: MusicChoice) => {
    hydrate();
    set({ choice });
    try {
      env.write(choice);
    } catch {
      // Not remembered; still applies to this visit.
    }
    started = true;
    play();
  };

  return {
    getState: () => state,
    /** What the server renders, and the first client render. */
    getServerState: (): MusicState => INITIAL,
    subscribe(listener: () => void) {
      listeners.add(listener);
      hydrate();
      return () => {
        listeners.delete(listener);
      };
    },
    /** Start the chosen track. Call inside a tap's handler. Does nothing when the choice is Off. */
    start() {
      hydrate();
      started = true;
      play();
    },
    /** Stop and rewind, as when the person leaves the recap. */
    stop,
    /** Pick a track (or Off) and remember it. Call inside a tap's handler: a track starts at once. */
    choose,
    /**
     * The toggle's tap: the next choice in order (Lo-fi, House, Classical,
     * Off). When a track is chosen but silent, because nothing has asked for
     * sound yet or the browser refused, the tap plays that track instead of
     * moving past it. Call inside a tap's handler.
     */
    cycle() {
      hydrate();
      if (state.choice !== "off" && (!started || refused)) choose(state.choice);
      else choose(nextMusicChoice(state.choice));
    },
    /** A mounted player holds the music; when the last one leaves, it stops. Returns the release. */
    hold() {
      holders += 1;
      cancelStop?.();
      cancelStop = null;
      let released = false;
      return () => {
        if (released) return;
        released = true;
        holders -= 1;
        if (holders > 0) return;
        cancelStop = env.defer(() => {
          cancelStop = null;
          if (holders === 0) stop();
        }, RELEASE_MS);
      };
    },
  };
}

const INITIAL: MusicState = { choice: DEFAULT_MUSIC, playing: false };

export type MusicEngine = ReturnType<typeof createMusicEngine>;
