import { describe, expect, it } from "vitest";
import { MARK, markWidth } from "./mark";

/** The numbers after each absolute M: where every shape starts. */
const starts = (d: string) => [...d.matchAll(/M([\d.]+)[ ,]([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe("the mark", () => {
  it("keeps its proportions at any height", () => {
    expect(markWidth(MARK.height)).toBe(MARK.width);
    expect(markWidth(66)).toBe(96);
  });

  it("starts every shape inside its box", () => {
    for (const d of [MARK.mount, MARK.frame, MARK.road, MARK.roadPlain]) {
      for (const [x, y] of starts(d)) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(MARK.width);
        expect(y).toBeGreaterThanOrEqual(MARK.top);
        expect(y).toBeLessThanOrEqual(MARK.top + MARK.height);
      }
    }
  });

  it("draws the frame as a ring and the road with three lane marks cut out", () => {
    expect(starts(MARK.frame)).toHaveLength(2);
    expect(starts(MARK.road)).toHaveLength(2);
    expect(MARK.road.match(/Zm/g)).toHaveLength(2);
    expect(starts(MARK.roadPlain)).toHaveLength(1);
  });
});
