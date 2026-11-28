"use client";

import type { PlayerChromeProps } from "@/components/looks/types";
import { PieceSvg } from "@/components/piece/PieceSvg";
import { tileFor } from "@/lib/piece";
import { PIECE_PALETTE_RULED, two } from "./primitives";

/**
 * The Plate Index chrome: hairline progress segments, the entry number, a
 * thumbnail of the piece with the tiles in place so far (the current slide's
 * tile arriving as the slide plays), and a boxed pause key.
 */
export function PlateChrome({ slides, index, progress, paused, onToggle, onPrev, onNext, piece, tilesRevealed }: PlayerChromeProps) {
  const arriving = tileFor(piece, slides[index]);
  // The arriving tile comes in over the first third of its slide; it follows the clock, so pause holds it.
  const arrival = Math.min(1, progress(index) * 3);
  const isFinale = slides[index] === "finale";
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-[7cqw] pt-[max(3.6cqw,env(safe-area-inset-top))] text-paper">
      <div className="flex gap-[0.8cqw]" aria-hidden>
        {slides.map((s, i) => (
          <div key={`${s}-${i}`} className="h-[max(2px,0.5cqw)] flex-1 overflow-hidden bg-line">
            <div className="h-full origin-left bg-paper" style={{ transform: `scaleX(${progress(i)})` }} />
          </div>
        ))}
      </div>
      <div className="mt-[2.4cqw] flex items-center justify-between">
        <p className="font-mono text-[2.8cqw] leading-none tracking-[0.09em] uppercase">
          No. {two(index + 1)} <span className="text-muted">/ {two(slides.length)}</span>
        </p>
        <div className="pointer-events-auto flex items-center gap-[2.4cqw]">
          <div className="border border-line bg-panel p-[0.6cqw]" style={{ width: "9.4cqw", height: "9.4cqw" }}>
            <PieceSvg
              piece={piece}
              palette={PIECE_PALETTE_RULED}
              reveal={(tile, i) => (isFinale || i < tilesRevealed - 1 ? 1 : i === tilesRevealed - 1 ? (tile === arriving ? arrival : 1) : 0)}
              title={`Your piece: ${tilesRevealed} of ${piece.tiles.length} tiles in place`}
              className="block h-full w-full"
            />
          </div>
          <button type="button" className="sr-only focus:not-sr-only" onClick={onPrev}>
            Previous
          </button>
          <button type="button" className="sr-only focus:not-sr-only" onClick={onNext}>
            Next
          </button>
          <button
            type="button"
            onClick={onToggle}
            aria-label={paused ? "Play" : "Pause"}
            aria-pressed={paused}
            className="flex h-[max(32px,9.4cqw)] items-center gap-[1.6cqw] border border-paper bg-ink px-[2.2cqw] font-mono text-[2.6cqw] leading-none tracking-[0.09em] uppercase"
          >
            {paused ? "Play" : "Pause"}
            {paused ? (
              <svg viewBox="0 0 16 16" className="size-[2.6cqw] fill-current" aria-hidden>
                <path d="M3 1.5v13l11-6.5-11-6.5Z" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" className="size-[2.6cqw] fill-current" aria-hidden>
                <path d="M3 1.5h3.5v13H3zM9.5 1.5H13v13H9.5z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
