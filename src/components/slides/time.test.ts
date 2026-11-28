import { describe, expect, it } from "vitest";
import { easeOut, phase } from "./time";

describe("slide phase", () => {
  const at = (t: number, reduced = false) => ({ t, reduced, duration: 5000 });

  it("is 0 before the start, 1 after the end, eased in between", () => {
    expect(phase(at(100), 200, 500)).toBe(0);
    expect(phase(at(700), 200, 500)).toBe(1);
    expect(phase(at(450), 200, 500)).toBeCloseTo(easeOut(0.5));
  });

  it("depends only on the clock reading, so a paused clock freezes it", () => {
    expect(phase(at(450), 200, 500)).toBe(phase(at(450), 200, 500));
  });

  it("shows the end state at once under reduced motion", () => {
    expect(phase(at(0, true), 200, 500)).toBe(1);
  });

  it("treats a zero-length animation as a step", () => {
    expect(phase(at(199), 200, 0)).toBe(0);
    expect(phase(at(200), 200, 0)).toBe(1);
  });
});
