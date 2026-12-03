"use client";

import type { PlayerChromeProps } from "@/components/looks/types";
import { MusicToggle } from "@/components/music";
import { two } from "./primitives";

/**
 * The Plate Index chrome: hairline progress segments, the entry number, the
 * music key (full-screen player only) and a boxed pause key. The keys sit
 * above the player's tap surface, so a tap on one never moves the story.
 *
 * `data-plate-chrome` lets the chrome take the colours of the slide under it
 * when that slide is a blue plate (`tokens.css`).
 */
export function PlateChrome({ slides, index, progress, paused, onToggle, onPrev, onNext, embedded = false }: PlayerChromeProps) {
  return (
    <div data-plate-chrome className="pointer-events-none absolute inset-x-0 top-0 z-20 px-[7cqw] pt-[max(3.6cqw,env(safe-area-inset-top))] text-paper transition-colors duration-300 [&_*]:transition-colors [&_*]:duration-300">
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
        <div className="pointer-events-auto flex items-center gap-[1.8cqw]">
          <button type="button" className="sr-only focus:not-sr-only" onClick={onPrev}>
            Previous
          </button>
          <button type="button" className="sr-only focus:not-sr-only" onClick={onNext}>
            Next
          </button>
          {!embedded && <MusicToggle />}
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
