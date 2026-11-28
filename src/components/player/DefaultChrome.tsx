"use client";

import { APP } from "@/lib/config";
import type { PlayerChromeProps } from "@/components/looks/types";

/** The Trading Floor look's chrome: progress bars, the app name and the pause control. */
export function DefaultChrome({ slides, progress, paused, onToggle, onPrev, onNext }: PlayerChromeProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-ink/80 to-transparent px-[3cqw] pt-[max(3cqw,env(safe-area-inset-top))] pb-[5cqw]">
      <div className="flex gap-[1cqw]" aria-hidden>
        {slides.map((s, i) => (
          <div key={`${s}-${i}`} className="h-[max(2px,0.7cqw)] flex-1 overflow-hidden rounded-full bg-paper/25">
            <div className="h-full origin-left rounded-full bg-paper" style={{ transform: `scaleX(${progress(i)})` }} />
          </div>
        ))}
      </div>
      <div className="mt-[2.6cqw] flex items-center justify-between">
        <span className="font-mono text-[2.9cqw] font-medium tracking-[0.14em] text-paper/70 uppercase">{APP.name}</span>
        <div className="pointer-events-auto flex items-center gap-[1cqw]">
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
            className="grid size-[max(32px,8cqw)] place-items-center text-paper/80 hover:text-paper"
          >
            {paused ? (
              <svg viewBox="0 0 16 16" className="size-[max(14px,3.6cqw)] fill-current" aria-hidden>
                <path d="M4 2.5v11l9-5.5-9-5.5Z" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" className="size-[max(14px,3.6cqw)] fill-current" aria-hidden>
                <path d="M3.5 2h3v12h-3zM9.5 2h3v12h-3z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
