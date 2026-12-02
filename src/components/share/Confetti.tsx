"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/player/useReducedMotion";
import { PALETTES } from "@/lib/share/looks/plate/palettes";
import { launchConfetti, stepConfetti } from "./confettiPieces";

/** The share palettes' own colours: the blue mark, ink, ochre and moss. All read on the cream ground. */
const COLORS = [PALETTES.paper.mark, PALETTES.paper.mark, PALETTES.paper.ink, PALETTES.ochre.ground, PALETTES.moss.ground];
const PIECES = 120;

/**
 * One burst of confetti over the end screen, when the finished card appears.
 * It is decoration only: it sits above the page without taking taps, is
 * hidden from screen readers, removes itself when the last piece has fallen,
 * and does not run at all for someone who asked for less motion.
 */
export function Confetti() {
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);

    const pieces = launchConfetti(PIECES, width, height, COLORS.length);
    let frame = 0;
    let last: number | null = null;
    const draw = (now: number) => {
      // A background tab can hand back a long gap; cap it so nothing jumps.
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
      last = now;
      const alive = stepConfetti(pieces, dt, height);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      for (const p of pieces) {
        if (p.delay > 0) continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        // Turning over in the air: the piece thins to a line and back.
        ctx.scale(1, Math.cos(p.phase));
        ctx.fillStyle = COLORS[p.color];
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive) frame = requestAnimationFrame(draw);
      else setDone(true);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  if (reduced || done) return null;
  // `fixed` resolves to the player's stage (a container), so the burst stays put while the end screen scrolls.
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-50 h-full w-full" />;
}
