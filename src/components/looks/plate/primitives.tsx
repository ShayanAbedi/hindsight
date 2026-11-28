"use client";

import type { CSSProperties, ElementType, ReactNode } from "react";
import type { SlideId } from "@/lib/contracts";
import { tileFor, type Piece, type PieceTile } from "@/lib/piece";
import type { PiecePalette } from "@/lib/piece/svg";
import { PieceSvg } from "@/components/piece/PieceSvg";
import { formatMoney } from "@/components/slides/format";
import { CountUp } from "@/components/slides/primitives";
import { usePhase } from "@/components/slides/time";

/**
 * Building blocks for the Plate Index slides. A slide is a catalogue entry on
 * a six-column hairline grid: a label, the fact in the serif, the tile it adds
 * to the piece as a flat plate, and rows of mono-labelled figures.
 *
 * Sizes are in cqw (percent of the stage width), so a slide scales from a
 * full-screen phone down to the landing page embed. A 9:16 stage is about
 * 178cqw tall; every slide is laid out to fit that and to breathe when taller.
 * Colours come from the look's tokens: `ink` is the ground, `paper` the text.
 */

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/** The piece in this look: black marks, a grey for the quiet ones, and the one blue accent. */
export const PIECE_PALETTE: PiecePalette = { ink: "#161616", soft: "#a3a097", accent: "#1f3bdb" };
/** The same, with hairlines showing how the piece is cut into tiles. */
export const PIECE_PALETTE_RULED: PiecePalette = { ...PIECE_PALETTE, rule: "#cfccc3" };

export const two = (n: number) => String(n).padStart(2, "0");

/** Side margin and column width of the six-column grid, in cqw. */
export const MARGIN = 7;
export const COLUMN = (100 - MARGIN * 2) / 6;

function GridLines() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} className="absolute top-0 bottom-0 w-px bg-paper/[0.065]" style={{ left: `${MARGIN + i * COLUMN}cqw` }} />
      ))}
    </div>
  );
}

/** The slide: ground, grid, the entry's label, then the content. The chrome sits in the top padding. */
export function Frame({ label, children }: { label: ReactNode; children: ReactNode }) {
  const p = usePhase(0, 400);
  return (
    <div className="absolute inset-0 flex flex-col bg-ink px-[7cqw] pt-[20cqw] pb-[7cqw] font-sans text-paper">
      <GridLines />
      <p className="relative font-mono text-[2.7cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase" style={{ opacity: p }}>
        {label}
      </p>
      <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}

/** Fades its children in with a small lift, starting `at` ms into the slide. */
export function Fade({ at = 0, dur = 500, children, className, as: Tag = "div", style }: { at?: number; dur?: number; children: ReactNode; className?: string; as?: ElementType; style?: CSSProperties }) {
  const p = usePhase(at, dur);
  return (
    <Tag className={className} style={{ ...style, opacity: p, transform: p < 1 ? `translateY(${(1 - p) * 1.6}cqw)` : undefined }}>
      {children}
    </Tag>
  );
}

/** The short line before the hero: "You made". */
export function Lead({ children, at = 100 }: { children: ReactNode; at?: number }) {
  return (
    <Fade at={at} as="p" className="mt-[4.4cqw] text-[4.6cqw] leading-[1.2]">
      {children}
    </Fade>
  );
}

/** Largest size, in cqw, at which `text` fits `budget` cqw of width for a face `em` wide per character. */
export function fit(text: string, max: number, em: number, budget = 86): number {
  return Math.min(max, budget / (Math.max(1, text.length) * em));
}

/** Largest size at which the longest word of a name fits the line. */
export function fitWords(name: string, max: number, em = 0.47, budget = 86): number {
  const longest = Math.max(1, ...name.split(" ").map((w) => w.length));
  return Math.min(max, budget / (longest * em));
}

/** The hero numeral, in the serif. `text` is the final string, used to size the line. */
export function Hero({ text, children, max = 40, className, at = 150 }: { text: string; children?: ReactNode; max?: number; className?: string; at?: number }) {
  const p = usePhase(at, 500);
  return (
    <p className={cx("font-display leading-[0.8] tracking-[-0.03em] whitespace-nowrap", className)} style={{ fontSize: `${fit(text, max, 0.47)}cqw`, opacity: p }}>
      {children ?? text}
    </p>
  );
}

/** A ticker as the hero, in the mono. */
export function TickerHero({ symbol, max = 30, at = 150 }: { symbol: string; max?: number; at?: number }) {
  const p = usePhase(at, 500);
  return (
    <p className="mt-[3cqw] font-mono leading-[0.86] font-medium tracking-[-0.03em] whitespace-nowrap" style={{ fontSize: `${fit(symbol, max, 0.6, 84)}cqw`, opacity: p }}>
      {symbol}
    </p>
  );
}

/** The word under the hero: "trades." */
export function Unit({ children, at = 600, className }: { children: ReactNode; at?: number; className?: string }) {
  return (
    <Fade at={at} as="p" className={cx("mt-[1.2cqw] font-display text-[11.5cqw] leading-none italic", className)}>
      {children}
    </Fade>
  );
}

/** A sentence set as the headline. */
export function Title({ children, at = 100, className }: { children: ReactNode; at?: number; className?: string }) {
  return (
    <Fade at={at} as="h2" className={cx("mt-[3cqw] font-display text-[10.4cqw] leading-[0.99] tracking-[-0.01em] text-balance", className)}>
      {children}
    </Fade>
  );
}

export function Body({ children, at = 700, className }: { children: ReactNode; at?: number; className?: string }) {
  return (
    <Fade at={at} as="p" className={cx("text-[4.1cqw] leading-[1.42] text-pretty", className)}>
      {children}
    </Fade>
  );
}

export function Ticker({ symbol, className }: { symbol: string; className?: string }) {
  return <span className={cx("font-mono font-medium tracking-[0.01em]", className)}>{symbol}</span>;
}

/** A market fact, printed small. Callers pass it only when the moment is verified. */
export function Fact({ children, at = 1800 }: { children: ReactNode; at?: number }) {
  return (
    <Fade at={at} as="p" className="font-mono text-[2.75cqw] leading-[1.45] text-muted">
      {children}
    </Fade>
  );
}

/** A catalogue row: mono label left, value flush right, a hairline above (ink above the first). */
export function Row({ name, children, first, at = 0 }: { name: ReactNode; children: ReactNode; first?: boolean; at?: number }) {
  const p = usePhase(at, 450);
  return (
    <div className={cx("flex items-baseline justify-between gap-[3cqw] border-t py-[2.1cqw]", first ? "border-paper" : "border-line")} style={{ opacity: p }}>
      <p className="font-mono text-[2.7cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">{name}</p>
      <div className="flex min-w-0 items-baseline gap-[2cqw] text-right">{children}</div>
    </div>
  );
}

/** A row's figure, in the serif. */
export function Val({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("font-display text-[7.4cqw] leading-none tabular-nums", className)}>{children}</p>;
}

/** A row's secondary note beside the figure. */
export function Aside({ children }: { children: ReactNode }) {
  return <p className="text-[3.3cqw] leading-none text-muted">{children}</p>;
}

/** Everything pinned to the foot of the slide. */
export function Foot({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("mt-auto pt-[3cqw]", className)}>{children}</div>;
}

/** One stage cqw, measured inside a plate's size container (which is as wide as the content column). */
const IN = 100 / (100 - MARGIN * 2);
/** Room a plate's caption takes under it, in the container's cqw. */
const CAPTION = (1.6 + 2.5 * 1.2 + 0.4) * IN;

/**
 * The slide's plate: the tile this slide adds to the piece, drawn alone inside
 * a hairline rectangle and captioned like a catalogue entry. The plate takes
 * the tile's own proportions and as much of the free height as it can, between
 * `height` (what a 9:16 stage can spare) and `max`. It wipes in from the left
 * on the slide clock. Renders nothing for a slide without a tile.
 */
export function TilePlate({ piece, slideId, height = 30, max = 74, at = 500, className }: { piece: Piece; slideId: SlideId; height?: number; max?: number; at?: number; className?: string }) {
  const tile = tileFor(piece, slideId);
  const p = usePhase(at, 900);
  if (!tile) return null;
  const index = piece.tiles.indexOf(tile);
  const ratio = `${tile.cols} / ${tile.rows}`;
  return (
    <div className={cx("min-h-0 flex-1 py-[3cqw]", className)} style={{ minHeight: `${height + 10.6}cqw`, maxHeight: `${max + 10.6}cqw` }}>
      {/* A size container: inside it, cqw and cqh measure the room left for the plate and its caption, not the stage. */}
      <div className="h-full" style={{ containerType: "size" }}>
        <div
          className="box-border border border-paper bg-panel"
          style={{
            width: `min(100cqw, calc((100cqh - ${CAPTION}cqw) * ${ratio}))`,
            height: `min(calc(100cqh - ${CAPTION}cqw), calc(100cqw / (${ratio})))`,
            padding: "max(6px, 4cqmin)",
          }}
        >
          <div className="h-full w-full" style={{ clipPath: p < 1 ? `inset(0 ${(1 - p) * 100}% 0 0)` : undefined }}>
            <PieceSvg piece={piece} palette={PIECE_PALETTE} only={tile} className="block h-full w-full" />
          </div>
        </div>
        <p className="flex justify-between font-mono leading-[1.2] tracking-[0.09em] text-muted uppercase" style={{ fontSize: `${2.5 * IN}cqw`, marginTop: `${1.6 * IN}cqw` }}>
          <span>
            Tile {two(index + 1)} · <span className="text-paper">{tile.label}</span>
          </span>
          <span>of {two(piece.tiles.length)}</span>
        </p>
      </div>
    </div>
  );
}

/** The whole piece, or the piece so far, in a square hairline plate `size` cqw wide. */
export function PiecePlate({ piece, reveal, size, title }: { piece: Piece; reveal?: number | ((tile: PieceTile, index: number) => number); size: number; title?: string }) {
  return (
    <div className="shrink-0 border border-paper bg-panel" style={{ width: `${size}cqw`, height: `${size}cqw`, padding: `${size * 0.045}cqw` }}>
      <PieceSvg piece={piece} palette={PIECE_PALETTE_RULED} reveal={reveal} title={title} className="block h-full w-full" />
    </div>
  );
}

/** The whole piece as a square plate that grows into the free height, between `min` and `max` cqw, with its caption under it. */
export function GrowingPiecePlate({ piece, reveal, min, max, title, caption }: { piece: Piece; reveal?: number | ((tile: PieceTile, index: number) => number); min: number; max: number; title?: string; caption: ReactNode }) {
  return (
    <div className="min-h-0 flex-1" style={{ minHeight: `${min + 5.8}cqw`, maxHeight: `${max + 5.8}cqw`, containerType: "size" }}>
      <div className="box-border border border-paper bg-panel" style={{ width: `min(100cqw, calc(100cqh - ${CAPTION + 1}cqw))`, height: `min(100cqw, calc(100cqh - ${CAPTION + 1}cqw))`, padding: "4cqmin" }}>
        <PieceSvg piece={piece} palette={PIECE_PALETTE_RULED} reveal={reveal} title={title} className="block h-full w-full" />
      </div>
      <div className="flex items-center justify-between font-mono leading-[1.2] tracking-[0.09em] text-muted uppercase" style={{ fontSize: `${2.5 * IN}cqw`, marginTop: `${1.6 * IN}cqw` }}>
        {caption}
      </div>
    </div>
  );
}

/** A private figure in the person's currency, counting up, with its code. */
export function Money({ amount, currency, at = 0, dur = 1200 }: { amount: number; currency: string | null; at?: number; dur?: number }) {
  const final = formatMoney(amount, currency);
  return (
    <span className="inline-flex items-baseline gap-[1.6cqw]">
      <CountUp value={amount} at={at} dur={dur} format={(n) => formatMoney(n, currency).text} />
      {final.code && <span className="font-mono text-[0.26em] font-medium tracking-[0.06em] text-muted">{final.code}</span>}
    </span>
  );
}

/** Marks a dollar figure as private to the person's own recap. */
export function PrivateNote({ at = 0 }: { at?: number }) {
  return (
    <Fade at={at} className="inline-flex items-center gap-[1.8cqw] border border-line bg-ink px-[2.2cqw] py-[1.3cqw] font-mono text-[2.5cqw] tracking-[0.09em] text-muted uppercase">
      <svg viewBox="0 0 12 14" className="h-[2.8cqw] w-auto fill-current" aria-hidden>
        <path d="M6 0a4 4 0 0 0-4 4v2H1a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1V4a4 4 0 0 0-4-4Zm-2.5 4a2.5 2.5 0 0 1 5 0v2h-5V4Z" />
      </svg>
      Only you see this number.
    </Fade>
  );
}

/** A quiz receipt: what they said, what the trades show, and whether the two agree. */
export function QuizReceipt({ said, did, matches, at = 0 }: { said: string; did: string; matches: boolean; at?: number }) {
  const stamp = usePhase(at + 600, 300);
  return (
    <Fade at={at} className="border-t border-paper bg-ink pt-[2.2cqw]">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[2.7cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">Quiz receipt</p>
        <p className={cx("border px-[1.6cqw] py-[0.7cqw] font-mono text-[2.4cqw] leading-none font-medium tracking-[0.09em] uppercase", matches ? "border-paper bg-paper text-ink" : "border-paper text-paper")} style={{ opacity: stamp }}>
          {matches ? "Checks out" : "Not quite"}
        </p>
      </div>
      <p className="mt-[1.8cqw] text-[3.9cqw] leading-[1.3] text-muted">{said}</p>
      <p className="mt-[0.4cqw] font-display text-[6.8cqw] leading-[1.06]">{did}</p>
    </Fade>
  );
}

export { CountUp };
