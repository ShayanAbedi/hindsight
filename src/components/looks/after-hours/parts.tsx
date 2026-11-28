"use client";

import type { CSSProperties, ReactNode } from "react";
import { PieceSvg } from "@/components/piece/PieceSvg";
import { formatMoney } from "@/components/slides/format";
import { usePhase } from "@/components/slides/time";
import type { Piece, PieceTile } from "@/lib/piece";
import { AH_PIECE } from "./palette";
import "./player.css";

/**
 * The After Hours building blocks: a room (one slide), a frame drawn in light
 * that hangs the piece or one tile of it, and the placard beneath. Sizes are
 * in container units so a slide works full screen and embedded small.
 */

export { AH_PIECE };

/** Number of a tile in the piece, from 1, and how many there are. */
export function tileNumber(piece: Piece, tile: PieceTile): { n: number; of: number } {
  return { n: piece.tiles.indexOf(tile) + 1, of: piece.tiles.length };
}

export function Room({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`ah-room ${className}`}>{children}</div>;
}

/** Fades in on the slide clock; still when paused, final at once with reduced motion. */
export function Fade({ at = 0, dur = 700, children, className = "", as: Tag = "div", style }: { at?: number; dur?: number; children: ReactNode; className?: string; as?: "div" | "p" | "li"; style?: CSSProperties }) {
  const p = usePhase(at, dur);
  return (
    <Tag className={className} style={{ ...style, opacity: p, transform: p < 1 ? `translateY(${(1 - p) * 1.2}cqw)` : undefined }}>
      {children}
    </Tag>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="ah-eyebrow">{children}</p>;
}

/**
 * A frame in light around one tile, or around the whole piece. The frame takes
 * the tile's own proportions, so every slide hangs a differently shaped work.
 * `maxW` and `maxH` bound the drawing, in cqw.
 */
export function Framed({
  piece,
  tile,
  whole,
  reveal,
  maxW = 78,
  maxH = 34,
  className = "",
  title,
}: {
  piece: Piece;
  tile?: PieceTile | null;
  whole?: boolean;
  reveal?: number | ((tile: PieceTile, index: number) => number);
  maxW?: number;
  maxH?: number;
  className?: string;
  title?: string;
}) {
  const arrive = usePhase(250, 1100);
  const aspect = whole || !tile ? 1 : tile.cols / tile.rows;
  const w = Math.min(maxW, maxH * aspect);
  const h = w / aspect;
  return (
    <div className={`ah-frame ${className}`}>
      <div className="ah-mat" style={{ width: `${w}cqw`, height: `${h}cqw` }}>
        {whole ? (
          <PieceSvg piece={piece} palette={AH_PIECE} reveal={reveal} className="ah-piece" title={title} />
        ) : tile ? (
          <div style={{ opacity: arrive, width: "100%", height: "100%" }}>
            <PieceSvg piece={piece} palette={AH_PIECE} only={tile} className="ah-piece" title={title} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** The placard: an italic title, a line of catalogue detail, then the reading. */
export function Placard({ title, detail, children, at = 1400, className = "" }: { title: ReactNode; detail?: ReactNode; children?: ReactNode; at?: number; className?: string }) {
  return (
    <Fade at={at} className={`ah-placard ${className}`}>
      <p className="ah-ptitle">{title}</p>
      {detail && <p className="ah-pdetail">{detail}</p>}
      {children}
    </Fade>
  );
}

/** The catalogue line under a tile's title. */
export function tileDetail(piece: Piece, tile: PieceTile | null): string | null {
  if (!tile) return null;
  const { n, of } = tileNumber(piece, tile);
  return `Tile ${n} of ${of} · ${tile.cols} × ${tile.rows}`;
}

/** A number or word set as the slide's hero, sized to fit the width. `em` is the face's average glyph width. */
export function Hero({ text, max = 40, budget = 86, em = 0.58, sans = false, className = "", children }: { text: string; max?: number; budget?: number; em?: number; sans?: boolean; className?: string; children?: ReactNode }) {
  const size = Math.min(max, budget / (Math.max(1, text.length) * em));
  return (
    <span className={`${sans ? "ah-hero-sans" : "ah-hero"} ${className}`} style={{ fontSize: `${size}cqw` }}>
      {children ?? text}
    </span>
  );
}

export function Ticker({ symbol, className = "" }: { symbol: string; className?: string }) {
  return <span className={`ah-ticker ${className}`}>{symbol}</span>;
}

/** A private figure in the person's currency, with its code. */
export function Money({ amount, currency, className = "" }: { amount: number; currency: string | null; className?: string }) {
  const m = formatMoney(amount, currency);
  return (
    <span className={`ah-money ${className}`}>
      {m.text}
      {m.code && <span className="ah-money-code">{m.code}</span>}
    </span>
  );
}

/** Dollar figures are private: only the person sees them, never a Share Card. */
export function PrivateNote({ at = 0 }: { at?: number }) {
  return (
    <Fade at={at} as="p" className="ah-private">
      <svg viewBox="0 0 12 14" aria-hidden>
        <path d="M6 0a4 4 0 0 0-4 4v2H1a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1V4a4 4 0 0 0-4-4Zm-2.5 4a2.5 2.5 0 0 1 5 0v2h-5V4Z" />
      </svg>
      Only you see this number.
    </Fade>
  );
}

/** What the quiz said against what the trades show, as a line on the placard. */
export function QuizLine({ said, did, matches }: { said: string; did: string; matches: boolean }) {
  return (
    <div className="ah-quiz">
      <p className="ah-quiz-label">Quiz receipt</p>
      <p className="ah-quiz-said">{said}</p>
      <p className="ah-quiz-did">
        {did} <span className="ah-verdict">{matches ? "Checks out" : "Not quite"}</span>
      </p>
    </div>
  );
}
