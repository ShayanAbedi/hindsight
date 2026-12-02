/**
 * The confetti on the end screen, as plain numbers so it can be tested
 * without a canvas. Two bursts leave the bottom corners, rise, then flutter
 * down and off the bottom. Sizes and speeds scale with the screen.
 */

export interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Width and height in px: squares and strips, like the look's marks. */
  w: number;
  h: number;
  /** Rotation in radians, and how fast it turns. */
  angle: number;
  spin: number;
  /** Where it is in its flutter, and how fast it flips. */
  phase: number;
  flip: number;
  /** Index into the colour list. */
  color: number;
  /** Seconds before it leaves the corner, so each burst is a spray and not one clump. */
  delay: number;
}

/** How hard the screen pulls, in screen heights per second squared. */
const GRAVITY = 1.7;
/** The fastest a piece falls once it has turned over, in screen heights per second. */
const FALL = 0.42;
/** How quickly sideways speed dies away, per second. */
const DRAG = 1.5;

export function launchConfetti(count: number, width: number, height: number, colors: number, random: () => number = Math.random): ConfettiPiece[] {
  const between = (lo: number, hi: number) => lo + (hi - lo) * random();
  const unit = Math.max(6, Math.min(width, height) * 0.02);
  return Array.from({ length: count }, (_, i) => {
    const fromLeft = i % 2 === 0;
    // High enough to reach between 45% and 100% of the way up the screen.
    const reach = between(0.45, 1) * height;
    const speed = Math.sqrt(2 * GRAVITY * height * reach);
    // Leaning in from the corner, 6 to 34 degrees off straight up.
    const lean = between(0.1, 0.6);
    const strip = random() < 0.4;
    return {
      x: fromLeft ? -unit : width + unit,
      y: height + unit,
      vx: (fromLeft ? 1 : -1) * Math.sin(lean) * speed * between(0.9, 1.5),
      vy: -Math.cos(lean) * speed,
      w: strip ? unit * 0.45 : unit,
      h: strip ? unit * 1.9 : unit,
      angle: between(0, Math.PI * 2),
      spin: between(-7, 7),
      phase: between(0, Math.PI * 2),
      flip: between(5, 11),
      color: Math.floor(random() * colors) % colors,
      delay: between(0, 0.35),
    };
  });
}

/** Move every piece on by `dt` seconds. Returns false once all of them have fallen off the bottom. */
export function stepConfetti(pieces: ConfettiPiece[], dt: number, height: number): boolean {
  let alive = false;
  for (const p of pieces) {
    if (p.delay > 0) {
      p.delay -= dt;
      alive = true;
      continue;
    }
    p.vy = Math.min(p.vy + GRAVITY * height * dt, FALL * height);
    p.vx *= Math.exp(-DRAG * dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += p.spin * dt;
    p.phase += p.flip * dt;
    if (p.vy < 0 || p.y < height + p.h * 2) alive = true;
  }
  return alive;
}
