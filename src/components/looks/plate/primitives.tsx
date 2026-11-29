"use client";

import type { CSSProperties, ElementType, ReactNode } from "react";
import type { RecapSummary, SlideId } from "@/lib/contracts";
import { formatMoney } from "@/components/slides/format";
import { CountUp } from "@/components/slides/primitives";
import { usePhase } from "@/components/slides/time";
import { CardProgress } from "./TraderCard";

/**
 * Building blocks for the Plate Index slides. A slide is a catalogue entry on
 * a six-column hairline grid: a label, the fact in the serif, one graphic
 * drawn from the numbers, and rows of mono-labelled figures. A slide that
 * fills a line of the Trader Card shows the card too (`./TraderCard`).
 *
 * Sizes are in cqw (percent of the stage width), so a slide scales from a
 * full-screen phone down to the landing page embed. A 9:16 stage is about
 * 178cqw tall; every slide is laid out to fit that and to breathe when taller.
 * Colours come from the look's tokens: `ink` is the ground, `paper` the text.
 */

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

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

/**
 * The slide: ground, grid, the entry's label, then the content. The chrome
 * sits in the top padding. With `summary` and `slideId`, the label row also
 * shows how many of the Trader Card's lines are filled so far.
 */
export function Frame({ label, children, summary, slideId }: { label: ReactNode; children: ReactNode; summary?: RecapSummary; slideId?: SlideId }) {
  const p = usePhase(0, 400);
  return (
    <div className="absolute inset-0 flex flex-col bg-ink px-[7cqw] pt-[20cqw] pb-[7cqw] font-sans text-paper">
      <GridLines />
      <div className="relative flex items-center justify-between gap-[3cqw]" style={{ opacity: p }}>
        <p className="font-mono text-[2.7cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">{label}</p>
        {summary && slideId && <CardProgress summary={summary} slideId={slideId} />}
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}

/** The look's one mark: a small blue square. It belongs to the Trader Card line a slide is filling. */
export function Mark({ className }: { className?: string }) {
  return <span aria-hidden className={cx("inline-block size-[2.2cqw] shrink-0 bg-(--plate-blue)", className)} />;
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

/** A catalogue row: mono label left, value flush right, a hairline above (ink above the first). `dense` rows are for slides that also show the card. */
export function Row({ name, children, first, at = 0, dense = false }: { name: ReactNode; children: ReactNode; first?: boolean; at?: number; dense?: boolean }) {
  const p = usePhase(at, 450);
  return (
    <div className={cx("flex items-baseline justify-between gap-[3cqw] border-t bg-ink", dense ? "py-[1.5cqw]" : "py-[2.1cqw]", first ? "border-paper" : "border-line")} style={{ opacity: p }}>
      <p className="font-mono text-[2.7cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">{name}</p>
      <div className="flex min-w-0 items-baseline gap-[2cqw] text-right">{children}</div>
    </div>
  );
}

/** A row's figure, in the serif. */
export function Val({ children, className, dense = false }: { children: ReactNode; className?: string; dense?: boolean }) {
  return <p className={cx("font-display leading-none tabular-nums", dense ? "text-[6.2cqw]" : "text-[7.4cqw]", className)}>{children}</p>;
}

/** A row's secondary note beside the figure. */
export function Aside({ children }: { children: ReactNode }) {
  return <p className="text-[3.3cqw] leading-none text-muted">{children}</p>;
}

/** Everything pinned to the foot of the slide. */
export function Foot({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("mt-auto pt-[3cqw]", className)}>{children}</div>;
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
