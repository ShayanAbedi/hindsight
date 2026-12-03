"use client";

import { useEffect, useSyncExternalStore } from "react";
import { MUSIC_CHOICES, MUSIC_STORAGE_KEY, musicLabel, type MusicChoice } from "./choices";
import { createMusicEngine, type MusicState } from "./engine";
import "./music.css";

export { MUSIC_CHOICES, musicLabel, type MusicChoice, type MusicTrack } from "./choices";

/**
 * The recap's music: three instrumental loops and Off. The chosen track starts
 * as soon as the browser allows it: at once where it permits that, otherwise
 * on the first tap or key press on the page, or a tap on the picker or the
 * toggle. It stops
 * when the person leaves the player and pauses while the tab is in the
 * background. The choice is remembered in this browser.
 */
const engine = createMusicEngine({
  createAudio: () => new Audio(),
  read: () => window.localStorage.getItem(MUSIC_STORAGE_KEY),
  write: (value) => window.localStorage.setItem(MUSIC_STORAGE_KEY, value),
  onVisibility: (listener) => document.addEventListener("visibilitychange", () => listener(document.hidden)),
  defer: (fn, ms) => {
    const timer = setTimeout(fn, ms);
    return () => clearTimeout(timer);
  },
});

/** Start the chosen track. Call inside the tap that opens the recap. Does nothing when the choice is Off. */
export const startMusic = () => engine.start();
/** Stop and rewind. The toggle does this itself when the player unmounts. */
export const stopMusic = () => engine.stop();

export function useMusic(): MusicState & { choose: (choice: MusicChoice) => void; cycle: () => void } {
  const state = useSyncExternalStore(engine.subscribe, engine.getState, engine.getServerState);
  return { ...state, choose: engine.choose, cycle: engine.cycle };
}

/**
 * Start the chosen track now, and if the browser refuses (no tap on this page
 * yet), again on the first tap or key press anywhere. Taps on the music
 * controls themselves are left to their own handlers, so choosing Off never
 * starts a track first.
 */
function useStartWhenAllowed() {
  useEffect(() => {
    const events = ["pointerup", "click", "keydown"] as const;
    const stopListening = () => events.forEach((type) => document.removeEventListener(type, retry, true));
    function retry(event: Event) {
      if (event.target instanceof Element && event.target.closest("[data-music-control]")) return;
      const now = engine.getState();
      if (now.playing) stopListening();
      else if (now.choice !== "off") engine.start();
    }
    engine.start();
    events.forEach((type) => document.addEventListener(type, retry, true));
    return stopListening;
  }, []);
}

function Bars({ playing }: { playing: boolean }) {
  return (
    <span aria-hidden className={playing ? "music-bars music-bars-playing" : "music-bars"}>
      <span />
      <span />
      <span />
    </span>
  );
}

const TOGGLE =
  "flex h-[max(32px,9.4cqw)] items-center gap-[1.6cqw] border border-paper bg-ink px-[2.2cqw] font-mono text-[2.6cqw] leading-none tracking-[0.09em] text-paper uppercase";

/**
 * The pill in the player's chrome: shows the track and moves to the next
 * choice on each tap (Lo-fi, House, Classical, Off). While it is mounted it
 * holds the music; when the player goes away the music stops.
 */
export function MusicToggle({ className = TOGGLE }: { className?: string }) {
  const { choice, playing, cycle } = useMusic();
  useEffect(() => engine.hold(), []);
  // The recap plays without a screen to tap first.
  useStartWhenAllowed();
  const off = choice === "off";
  return (
    <button
      type="button"
      data-music-control
      onClick={cycle}
      aria-label={off ? "Music is off. Turn on music" : `Music: ${musicLabel(choice)}. Change music`}
      className={className}
    >
      <Bars playing={playing && !off} />
      {off ? "Music off" : musicLabel(choice)}
    </button>
  );
}

/**
 * The choice on the loading screen: four options as a radio group. The chosen
 * track plays as soon as the browser allows, so what is shown as selected is
 * what is heard; picking another switches at once.
 */
export function MusicPicker({ className }: { className?: string }) {
  const { choice, playing, choose } = useMusic();
  // It keeps playing into the recap; it stops if the person leaves without one starting.
  useEffect(() => engine.hold(), []);
  useStartWhenAllowed();
  return (
    <div className={className}>
      <p id="music-picker-label" className="flex items-center gap-2 font-mono text-[0.68rem] tracking-[0.09em] text-muted uppercase">
        <Bars playing={playing && choice !== "off"} />
        Music
      </p>
      <div role="radiogroup" data-music-control aria-labelledby="music-picker-label" className="mt-2 grid grid-cols-4 border border-paper">
        {MUSIC_CHOICES.map((option, i) => {
          const selected = option.id === choice;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => choose(option.id)}
              className={`min-h-11 px-1 font-mono text-[0.68rem] tracking-[0.07em] uppercase ${i > 0 ? "border-l border-paper" : ""} ${
                selected ? "bg-paper text-ink" : "bg-ink text-paper hover:bg-panel"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
