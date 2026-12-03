import { describe, expect, it } from "vitest";
import { DEFAULT_MUSIC, MUSIC_CHOICES, nextMusicChoice, parseMusicChoice } from "./choices";
import { createMusicEngine, type AudioLike } from "./engine";

/** A stand-in audio element that records what was asked of it. */
function fakeAudio(opts: { refuse?: boolean } = {}) {
  const handlers = new Map<string, (() => void)[]>();
  const emit = (type: string) => handlers.get(type)?.forEach((h) => h());
  const audio: AudioLike & { plays: number; paused: boolean } = {
    src: "",
    loop: false,
    preload: "",
    currentTime: 0,
    plays: 0,
    paused: true,
    play() {
      if (opts.refuse) return Promise.reject(new DOMException("blocked", "NotAllowedError"));
      audio.plays += 1;
      audio.paused = false;
      emit("playing");
      return Promise.resolve();
    },
    pause() {
      if (audio.paused) return;
      audio.paused = true;
      emit("pause");
    },
    addEventListener(type, listener) {
      handlers.set(type, [...(handlers.get(type) ?? []), listener]);
    },
  };
  return audio;
}

function setup(opts: { stored?: string | null; refuse?: boolean; storageBlocked?: boolean } = {}) {
  const audio = fakeAudio({ refuse: opts.refuse });
  let stored = opts.stored ?? null;
  let created = 0;
  let visibility: ((hidden: boolean) => void) | null = null;
  const timers: (() => void)[] = [];
  const engine = createMusicEngine({
    createAudio: () => {
      created += 1;
      return audio;
    },
    read: () => {
      if (opts.storageBlocked) throw new Error("blocked");
      return stored;
    },
    write: (value) => {
      if (opts.storageBlocked) throw new Error("blocked");
      stored = value;
    },
    onVisibility: (listener) => {
      visibility = listener;
    },
    defer: (fn) => {
      timers.push(fn);
      return () => {
        const i = timers.indexOf(fn);
        if (i >= 0) timers.splice(i, 1);
      };
    },
  });
  return {
    engine,
    audio,
    stored: () => stored,
    created: () => created,
    setHidden: (hidden: boolean) => visibility?.(hidden),
    runTimers: () => timers.splice(0).forEach((fn) => fn()),
  };
}

describe("music choices", () => {
  it("offers three tracks and off, in the toggle's order", () => {
    expect(MUSIC_CHOICES.map((c) => c.id)).toEqual(["lofi", "house", "classical", "off"]);
    expect(nextMusicChoice("lofi")).toBe("house");
    expect(nextMusicChoice("classical")).toBe("off");
    expect(nextMusicChoice("off")).toBe("lofi");
  });

  it("reads anything unknown as the default", () => {
    expect(parseMusicChoice("house")).toBe("house");
    expect(parseMusicChoice("off")).toBe("off");
    expect(parseMusicChoice("polka")).toBe(DEFAULT_MUSIC);
    expect(parseMusicChoice(null)).toBe(DEFAULT_MUSIC);
  });
});

describe("music engine", () => {
  it("makes no sound and no audio element until a tap asks for it", () => {
    const { engine, audio, created } = setup();
    engine.subscribe(() => {});
    expect(created()).toBe(0);
    expect(audio.plays).toBe(0);
    expect(engine.getState()).toEqual({ choice: DEFAULT_MUSIC, playing: false });
  });

  it("starts the default track, looping, on start", () => {
    const { engine, audio } = setup();
    engine.start();
    expect(DEFAULT_MUSIC).toBe("house");
    expect(audio.src).toBe("/audio/house.mp3");
    expect(audio.loop).toBe(true);
    expect(engine.getState().playing).toBe(true);
  });

  it("plays the remembered choice", () => {
    const { engine, audio } = setup({ stored: "classical" });
    engine.start();
    expect(audio.src).toBe("/audio/classical.mp3");
  });

  it("stays silent on start when the remembered choice is off", () => {
    const { engine, audio, created } = setup({ stored: "off" });
    engine.start();
    expect(created()).toBe(0);
    expect(audio.plays).toBe(0);
    expect(engine.getState()).toEqual({ choice: "off", playing: false });
  });

  it("switches track at once on a choice and remembers it", () => {
    const { engine, audio, stored } = setup();
    engine.start();
    engine.choose("lofi");
    expect(audio.src).toBe("/audio/lofi.mp3");
    expect(stored()).toBe("lofi");
    expect(engine.getState()).toEqual({ choice: "lofi", playing: true });
  });

  it("cycles lo-fi, house, classical, off and back", () => {
    const { engine, audio } = setup({ stored: "lofi" });
    engine.start();
    engine.cycle();
    expect(engine.getState().choice).toBe("house");
    engine.cycle();
    expect(engine.getState().choice).toBe("classical");
    engine.cycle();
    expect(engine.getState()).toEqual({ choice: "off", playing: false });
    expect(audio.paused).toBe(true);
    engine.cycle();
    expect(engine.getState()).toEqual({ choice: "lofi", playing: true });
  });

  it("does not reload the track when the same one is chosen again", () => {
    const { engine, audio } = setup();
    engine.start();
    audio.currentTime = 42;
    engine.choose(DEFAULT_MUSIC);
    expect(audio.currentTime).toBe(42);
  });

  it("pauses while the tab is hidden and resumes when it comes back", () => {
    const { engine, audio, setHidden } = setup();
    engine.start();
    setHidden(true);
    expect(audio.paused).toBe(true);
    expect(engine.getState().playing).toBe(false);
    setHidden(false);
    expect(engine.getState().playing).toBe(true);
  });

  it("does not resume after a stop", () => {
    const { engine, audio, setHidden } = setup();
    engine.start();
    engine.stop();
    expect(audio.currentTime).toBe(0);
    setHidden(true);
    setHidden(false);
    expect(audio.paused).toBe(true);
  });

  it("stays off, without throwing, when the browser refuses to play", async () => {
    const { engine } = setup({ refuse: true });
    engine.start();
    await Promise.resolve();
    expect(engine.getState().playing).toBe(false);
  });

  it("starts on a later tap when the browser refused the first start", async () => {
    const opts = { refuse: true };
    const audio = fakeAudio(opts);
    const engine = createMusicEngine({ createAudio: () => audio, read: () => null, write: () => {}, onVisibility: () => {}, defer: () => () => {} });
    engine.start();
    await Promise.resolve();
    expect(engine.getState().playing).toBe(false);
    opts.refuse = false;
    engine.start();
    expect(engine.getState()).toEqual({ choice: DEFAULT_MUSIC, playing: true });
    expect(audio.src).toBe("/audio/house.mp3");
  });

  it("plays the chosen track on the toggle's tap when the browser had refused it, instead of moving to the next one", async () => {
    const opts = { refuse: true };
    const audio = fakeAudio(opts);
    const engine = createMusicEngine({ createAudio: () => audio, read: () => null, write: () => {}, onVisibility: () => {}, defer: () => () => {} });
    // The recap opened without a tap: House is shown as chosen, but the browser would not start it.
    engine.start();
    await Promise.resolve();
    expect(engine.getState()).toEqual({ choice: "house", playing: false });

    // The first tap on the toggle is that tap.
    opts.refuse = false;
    engine.cycle();
    expect(engine.getState()).toEqual({ choice: "house", playing: true });

    // Now that it plays, the next tap moves on.
    engine.cycle();
    expect(engine.getState()).toEqual({ choice: "classical", playing: true });
  });

  it("plays the chosen track on the toggle's first tap when nothing has asked for sound yet", () => {
    const { engine } = setup({ stored: "lofi" });
    engine.cycle();
    expect(engine.getState()).toEqual({ choice: "lofi", playing: true });
    engine.cycle();
    expect(engine.getState().choice).toBe("house");
  });

  it("still turns music on from off with one tap", () => {
    const { engine } = setup({ stored: "off" });
    engine.cycle();
    expect(engine.getState()).toEqual({ choice: "lofi", playing: true });
  });

  it("works for the visit when storage is blocked", () => {
    const { engine, audio } = setup({ storageBlocked: true });
    engine.start();
    engine.choose("classical");
    expect(audio.src).toBe("/audio/classical.mp3");
  });

  it("stops when the last holder leaves, but not when one remounts at once", () => {
    const { engine, audio, runTimers } = setup();
    engine.start();
    const release = engine.hold();
    release();
    const again = engine.hold();
    runTimers();
    expect(audio.paused).toBe(false);
    again();
    runTimers();
    expect(audio.paused).toBe(true);
  });

  it("tells subscribers when the state changes", () => {
    const { engine } = setup();
    let calls = 0;
    const off = engine.subscribe(() => {
      calls += 1;
    });
    engine.start();
    expect(calls).toBe(1);
    engine.choose("off");
    const seen = calls;
    expect(seen).toBeGreaterThan(1);
    off();
    engine.choose("house");
    expect(calls).toBe(seen);
  });
});
