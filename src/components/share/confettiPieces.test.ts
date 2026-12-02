import { describe, expect, it } from "vitest";
import { launchConfetti, stepConfetti } from "./confettiPieces";

/** A repeatable stand-in for Math.random. */
function seeded(seed = 7) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const W = 390;
const H = 844;

describe("confetti", () => {
  it("leaves both bottom corners, heading up and inward", () => {
    const pieces = launchConfetti(80, W, H, 4, seeded());
    expect(pieces).toHaveLength(80);
    expect(pieces.filter((p) => p.x < 0)).toHaveLength(40);
    for (const p of pieces) {
      expect(p.y).toBeGreaterThan(H);
      expect(p.vy).toBeLessThan(0);
      expect(Math.sign(p.vx)).toBe(p.x < 0 ? 1 : -1);
      expect(p.color).toBeGreaterThanOrEqual(0);
      expect(p.color).toBeLessThan(4);
    }
  });

  it("rises onto the screen, never above the top by much, and is gone within six seconds", () => {
    const pieces = launchConfetti(80, W, H, 4, seeded());
    let highest = Infinity;
    let seconds = 0;
    let alive = true;
    while (alive && seconds < 20) {
      alive = stepConfetti(pieces, 1 / 60, H);
      seconds += 1 / 60;
      highest = Math.min(highest, ...pieces.map((p) => p.y));
    }
    expect(alive).toBe(false);
    expect(seconds).toBeLessThan(6);
    expect(seconds).toBeGreaterThan(2);
    // Something reaches the top third; nothing flies far off the top.
    expect(highest).toBeLessThan(H / 3);
    expect(highest).toBeGreaterThan(-H * 0.1);
    for (const p of pieces) expect(p.y).toBeGreaterThan(H);
  });

  it("is the same spray for the same random numbers", () => {
    expect(launchConfetti(10, W, H, 4, seeded(3))).toEqual(launchConfetti(10, W, H, 4, seeded(3)));
  });
});
