import { describe, expect, it } from "vitest";
import { clockReducer, createClock, inLeadIn, isPlaying, leadOf, slideProgress, type ClockEvent, type ClockState } from "./clock";

const run = (state: ClockState, ...events: ClockEvent[]) => events.reduce(clockReducer, state);
const tick = (dt: number): ClockEvent => ({ type: "tick", dt });

describe("player clock", () => {
  it("starts on the first slide, playing", () => {
    const s = createClock([1000, 2000, 3000]);
    expect(s.index).toBe(0);
    expect(s.elapsed).toBe(0);
    expect(s.finished).toBe(false);
    expect(isPlaying(s)).toBe(true);
  });

  it("advances elapsed time on tick and moves to the next slide at the boundary", () => {
    let s = run(createClock([1000, 2000]), tick(400));
    expect(s).toMatchObject({ index: 0, elapsed: 400 });
    s = run(s, tick(600));
    expect(s).toMatchObject({ index: 1, elapsed: 0, finished: false });
  });

  it("finishes at the end of the last slide and stops counting", () => {
    let s = run(createClock([1000, 500]), tick(1000), tick(499));
    expect(s.finished).toBe(false);
    s = run(s, tick(10));
    expect(s).toMatchObject({ index: 1, elapsed: 500, finished: true });
    expect(isPlaying(s)).toBe(false);
    expect(run(s, tick(1000))).toBe(s);
  });

  it("ignores ticks while paused, whatever the reason", () => {
    const s = run(createClock([1000]), tick(100), { type: "pause", reason: "hold" });
    expect(isPlaying(s)).toBe(false);
    expect(run(s, tick(500)).elapsed).toBe(100);
  });

  it("keeps paused until every reason is lifted", () => {
    let s = run(
      createClock([1000]),
      { type: "pause", reason: "hold" },
      { type: "pause", reason: "hidden" },
      { type: "resume", reason: "hold" },
    );
    expect(isPlaying(s)).toBe(false);
    s = run(s, { type: "resume", reason: "hidden" }, tick(50));
    expect(isPlaying(s)).toBe(true);
    expect(s.elapsed).toBe(50);
  });

  it("does not stack the same pause reason twice", () => {
    const s = run(
      createClock([1000]),
      { type: "pause", reason: "hold" },
      { type: "pause", reason: "hold" },
      { type: "resume", reason: "hold" },
    );
    expect(isPlaying(s)).toBe(true);
  });

  it("toggles a pause reason (space bar)", () => {
    let s = run(createClock([1000]), { type: "toggle", reason: "user" });
    expect(s.pausedBy).toEqual(["user"]);
    s = run(s, { type: "toggle", reason: "user" });
    expect(s.pausedBy).toEqual([]);
  });

  it("next jumps to the start of the following slide", () => {
    const s = run(createClock([1000, 1000, 1000]), tick(300), { type: "next" });
    expect(s).toMatchObject({ index: 1, elapsed: 0 });
  });

  it("next on the last slide finishes", () => {
    const s = run(createClock([1000, 1000]), { type: "next" }, { type: "next" });
    expect(s).toMatchObject({ index: 1, finished: true, elapsed: 1000 });
  });

  it("prev goes back one slide, or restarts the first", () => {
    let s = run(createClock([1000, 1000]), { type: "next" }, tick(200), { type: "prev" });
    expect(s).toMatchObject({ index: 0, elapsed: 0 });
    s = run(s, tick(300), { type: "prev" });
    expect(s).toMatchObject({ index: 0, elapsed: 0 });
  });

  it("prev from the end screen returns to the start of the last slide", () => {
    const s = run(createClock([1000, 1000]), { type: "next" }, { type: "next" }, { type: "prev" });
    expect(s).toMatchObject({ index: 1, elapsed: 0, finished: false });
  });

  it("navigation keeps a deliberate pause", () => {
    const s = run(createClock([1000, 1000]), { type: "toggle", reason: "user" }, { type: "next" }, tick(500));
    expect(s).toMatchObject({ index: 1, elapsed: 0, pausedBy: ["user"] });
  });

  it("goto clamps to the slide range and unfinishes", () => {
    let s = run(createClock([1000, 1000, 1000]), { type: "goto", index: 9 });
    expect(s.index).toBe(2);
    s = run(s, { type: "next" }, { type: "goto", index: -4 });
    expect(s).toMatchObject({ index: 0, elapsed: 0, finished: false });
  });

  it("restart returns to the first slide and keeps pause reasons", () => {
    const s = run(createClock([1000, 1000]), { type: "pause", reason: "hidden" }, { type: "next" }, { type: "next" }, { type: "restart" });
    expect(s).toMatchObject({ index: 0, elapsed: 0, finished: false, pausedBy: ["hidden"] });
  });

  it("reset swaps in new durations from the top", () => {
    const s = run(createClock([1000, 1000]), { type: "next" }, { type: "reset", durations: [500, 500, 500] });
    expect(s).toMatchObject({ index: 0, elapsed: 0, durations: [500, 500, 500] });
  });

  it("ignores non-positive or non-finite ticks", () => {
    const s = createClock([1000]);
    expect(run(s, tick(-5))).toBe(s);
    expect(run(s, tick(Number.NaN))).toBe(s);
  });

  it("reports progress per slide for the progress bars", () => {
    const s = run(createClock([1000, 2000, 1000]), tick(1000), tick(500));
    expect([0, 1, 2].map((i) => slideProgress(s, i))).toEqual([1, 0.25, 0]);
    const done = run(s, { type: "next" }, { type: "next" });
    expect([0, 1, 2].map((i) => slideProgress(done, i))).toEqual([1, 1, 1]);
  });

  it("handles an empty slide list without crashing", () => {
    const s = createClock([]);
    expect(s.finished).toBe(true);
    expect(run(s, tick(100), { type: "next" }, { type: "prev" }).index).toBe(0);
  });
});

describe("player clock: lead-ins", () => {
  // Three slides of 3 s each; the first two open with a 1 s lead-in, the third has none.
  const clock = () => createClock([3000, 3000, 3000], [1000, 1000, 0]);

  it("starts a slide in its lead-in and leaves it as time passes", () => {
    let s = clock();
    expect(inLeadIn(s)).toBe(true);
    s = run(s, tick(999));
    expect(inLeadIn(s)).toBe(true);
    s = run(s, tick(1));
    expect(inLeadIn(s)).toBe(false);
    expect(s).toMatchObject({ index: 0, elapsed: 1000 });
  });

  it("a tap forward during the lead-in cuts to the reveal; the next tap moves on", () => {
    let s = run(clock(), tick(300), { type: "next" });
    expect(s).toMatchObject({ index: 0, elapsed: 1000 });
    s = run(s, { type: "next" });
    expect(s).toMatchObject({ index: 1, elapsed: 0 });
    expect(inLeadIn(s)).toBe(true);
  });

  it("a slide without a lead-in moves on at the first tap", () => {
    const s = run(clock(), { type: "goto", index: 2 }, { type: "next" });
    expect(s.finished).toBe(true);
  });

  it("running out of time plays the next slide's lead-in", () => {
    const s = run(clock(), tick(3000));
    expect(s).toMatchObject({ index: 1, elapsed: 0 });
    expect(inLeadIn(s)).toBe(true);
  });

  it("going back lands on the previous slide's reveal, not its lead-in", () => {
    let s = run(clock(), { type: "next" }, { type: "next" }, tick(200), { type: "prev" });
    expect(s).toMatchObject({ index: 0, elapsed: 1000 });
    expect(inLeadIn(s)).toBe(false);
    // On the first slide, back restarts its reveal.
    s = run(s, tick(700), { type: "prev" });
    expect(s).toMatchObject({ index: 0, elapsed: 1000 });
  });

  it("back from the end screen lands on the last slide's reveal", () => {
    const s = run(createClock([2000, 2000], [500, 500]), { type: "goto", index: 1 }, { type: "next" }, { type: "prev" });
    expect(s).toMatchObject({ index: 1, elapsed: 500, finished: false });
  });

  it("goto skips the lead-in; restart plays it again", () => {
    let s = run(clock(), { type: "goto", index: 1 });
    expect(s).toMatchObject({ index: 1, elapsed: 1000 });
    s = run(s, { type: "restart" });
    expect(s).toMatchObject({ index: 0, elapsed: 0 });
    expect(inLeadIn(s)).toBe(true);
  });

  it("the progress bar covers the lead-in and the reveal as one", () => {
    const s = run(clock(), tick(1500));
    expect(slideProgress(s, 0)).toBe(0.5);
  });

  it("reset swaps in new lead-ins with the durations", () => {
    const s = run(clock(), { type: "next" }, { type: "reset", durations: [800, 800], leads: [200, 0] });
    expect(s).toMatchObject({ index: 0, elapsed: 0, durations: [800, 800], leads: [200, 0] });
    expect(leadOf(s, 1)).toBe(0);
  });

  it("never lets a lead-in outlast its slide, and reads a missing one as none", () => {
    const s = createClock([1000, 1000], [5000]);
    expect(s.leads).toEqual([1000, 0]);
  });

  it("holding during a lead-in freezes it", () => {
    const s = run(clock(), tick(400), { type: "pause", reason: "hold" }, tick(2000));
    expect(s.elapsed).toBe(400);
    expect(inLeadIn(s)).toBe(true);
  });
});
