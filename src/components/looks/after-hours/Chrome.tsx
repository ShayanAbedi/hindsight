"use client";

import { PieceSvg } from "@/components/piece/PieceSvg";
import type { PlayerChromeProps } from "@/components/looks/types";
import { tileFor } from "@/lib/piece";
import { AH_PIECE } from "./palette";
import "./player.css";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * After Hours chrome: hairline segments, the room number, a small framed
 * thumbnail of the piece as it stands, and the pause control. The tile this
 * slide adds arrives in the thumbnail during the slide, on the player clock.
 */
export function Chrome({ slides, index, progress, paused, onToggle, onPrev, onNext, piece, tilesRevealed }: PlayerChromeProps) {
  const current = tileFor(piece, slides[index]);
  // The current tile lands over the first third of its slide.
  const arriving = current ? Math.min(1, progress(index) * 3) : 1;
  const reveal = (_: unknown, i: number) => {
    if (i < tilesRevealed - (current ? 1 : 0)) return 1;
    if (current && i === tilesRevealed - 1) return arriving;
    return 0;
  };
  return (
    <div className="ah-chrome">
      <div className="ah-segs" aria-hidden>
        {slides.map((s, i) => (
          <span key={`${s}-${i}`}>
            <i style={{ transform: `scaleX(${progress(i)})` }} />
          </span>
        ))}
      </div>
      <div className="ah-chrome-row">
        <span className="ah-room-no">
          No. {pad2(index + 1)} of {pad2(slides.length)}
        </span>
        <div className="ah-chrome-right">
          <span className="ah-thumb" aria-hidden>
            <PieceSvg piece={piece} palette={AH_PIECE} reveal={reveal} />
          </span>
          <button type="button" className="sr-only focus:not-sr-only" onClick={onPrev}>
            Previous
          </button>
          <button type="button" className="sr-only focus:not-sr-only" onClick={onNext}>
            Next
          </button>
          <button type="button" onClick={onToggle} aria-label={paused ? "Play" : "Pause"} aria-pressed={paused} className="ah-pause">
            {paused ? (
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M4 2.5v11l9-5.5-9-5.5Z" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M4 2h2.4v12H4zM9.6 2H12v12H9.6z" />
              </svg>
            )}
            <span>{paused ? "Play" : "Pause"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
