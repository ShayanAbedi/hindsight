"use client";

import { useMemo, type CSSProperties, type ElementType, type ReactNode } from "react";
import type { RecapSummary, SlideId } from "@/lib/contracts";
import { CountUp } from "@/components/slides/CountUp";
import { playableSlides } from "@/components/slides/format";
import { easeOut, usePhase, useSlideTime } from "@/components/slides/time";
import { leadInLine, useLeadIn } from "@/components/player/leadin";
import { plateFor } from "./plates";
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
 *
 * Blue is the look's one colour, and a slide spends it once: on its headline
 * figure (`Hero`, `TickerHero`, `Unit`, or the italic words of a `Title`),
 * and on that same figure where the slide's graphic draws it.
 */

/** The look's blue as a text colour. On a blue plate the token is cream, so this needs no second thought there. */
export const BLUE = "text-(--plate-blue)";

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
 * The lead-in, set where the slide's headline will go: one short line at a
 * time in the serif, each lifting in and out, the last in italic. It reads
 * the player's clock, so a hold freezes it mid-line.
 */
function LeadInLines() {
  const line = leadInLine(useLeadIn());
  if (!line) return null;
  const opacity = line.enter * (1 - line.exit);
  const lift = (1 - line.enter) * 2.2 - line.exit * 1.4;
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center pb-[18cqw]">
      <p
        key={line.index}
        className={cx("max-w-[84cqw] font-display text-[12cqw] leading-[1.02] tracking-[-0.01em] text-balance", line.last && "italic")}
        style={{ opacity, transform: `translateY(${lift}cqw)` }}
      >
        {line.text}
      </p>
    </div>
  );
}

/**
 * A slide says one thing, so its content sits in the middle of the space between the label and
 * the foot (or the bottom, when there is no foot) rather than leaving the lower half empty.
 */
const CENTRED = "[&>:first-child]:mt-auto [&>:last-child:not([data-foot])]:mb-auto";

/**
 * The slide: ground, grid, the entry's label, then the content. The chrome
 * sits in the top padding. With `summary` and `slideId`, the label row also
 * shows how many of the Trader Card's lines are filled so far.
 *
 * While the slide's lead-in plays, the label stays and the lead-in lines
 * stand in for the content, which is held back (out of the way of taps and
 * screen readers) until its own clock starts at zero. `top` keeps a full
 * slide (the finale) laid out from the top instead of centred.
 *
 * The lead-in that opens a chapter, and all of the finale, are printed on a
 * blue plate (`./plates`); the ground turns back to cream as the content arrives.
 */
export function Frame({ label, children, summary, slideId, top = false }: { label: ReactNode; children: ReactNode; summary?: RecapSummary; slideId?: SlideId; top?: boolean }) {
  const lead = useLeadIn();
  const time = useSlideTime();
  const own = usePhase(0, 400);
  // With a lead-in the label arrives with the first line; without one, with the content.
  const labelIn = lead ? easeOut(Math.min(1, Math.max(0, lead.t / 400))) : own;
  const waiting = lead != null && time.t < 0;
  // Things a slide draws without a fade of their own (rules, boxes) come in softly rather than popping.
  const arrive = lead ? easeOut(Math.min(1, Math.max(0, time.t / 260))) : 1;
  const deck = useMemo(() => (summary ? playableSlides(summary) : []), [summary]);
  const plate = slideId ? plateFor(deck, slideId, waiting) : null;
  return (
    <div data-plate={plate ?? undefined} className="absolute inset-0 flex flex-col bg-ink px-[7cqw] pt-[20cqw] pb-[7cqw] font-sans text-paper transition-colors duration-300">
      <GridLines />
      <div className="relative flex items-center justify-between gap-[3cqw]" style={{ opacity: labelIn }}>
        <p className="font-mono text-[2.7cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase transition-colors duration-300">{label}</p>
        {summary && slideId && <CardProgress summary={summary} slideId={slideId} />}
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <LeadInLines />
        {/* No opacity once arrived: an opacity here would trap a slide's own controls under the player's tap surface. */}
        <div className={cx("relative flex min-h-0 flex-1 flex-col", !top && CENTRED)} style={{ visibility: waiting ? "hidden" : undefined, opacity: arrive < 1 ? arrive : undefined }}>
          {children}
        </div>
      </div>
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

/** The hero numeral, in the serif and the blue. `text` is the final string, used to size the line. */
export function Hero({ text, children, max = 40, className, at = 150 }: { text: string; children?: ReactNode; max?: number; className?: string; at?: number }) {
  const p = usePhase(at, 500);
  return (
    <p className={cx("font-display leading-[0.8] tracking-[-0.03em] whitespace-nowrap", BLUE, className)} style={{ fontSize: `${fit(text, max, 0.47)}cqw`, opacity: p }}>
      {children ?? text}
    </p>
  );
}

/** A ticker as the hero, in the mono and the blue. */
export function TickerHero({ symbol, max = 30, at = 150 }: { symbol: string; max?: number; at?: number }) {
  const p = usePhase(at, 500);
  return (
    <p className={cx("mt-[3cqw] font-mono leading-[0.86] font-medium tracking-[-0.03em] whitespace-nowrap", BLUE)} style={{ fontSize: `${fit(symbol, max, 0.6, 84)}cqw`, opacity: p }}>
      {symbol}
    </p>
  );
}

/** The word under the hero, in the blue with it: "trades." */
export function Unit({ children, at = 600, className }: { children: ReactNode; at?: number; className?: string }) {
  return (
    <Fade at={at} as="p" className={cx("mt-[1.2cqw] font-display text-[11.5cqw] leading-none italic", BLUE, className)}>
      {children}
    </Fade>
  );
}

/** A sentence set as the headline. Its italic words are the slide's blue, unless `plain`: for a slide whose blue is spent elsewhere. */
export function Title({ children, at = 100, className, plain = false }: { children: ReactNode; at?: number; className?: string; plain?: boolean }) {
  return (
    <Fade at={at} as="h2" className={cx("mt-[3cqw] font-display text-[10.4cqw] leading-[0.99] tracking-[-0.01em] text-balance", !plain && "[&_i]:text-(--plate-blue)", className)}>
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
    <div className={cx("flex items-baseline justify-between gap-[3cqw] border-t bg-ink", dense ? "py-[1.5cqw]" : "py-[2.8cqw]", first ? "border-paper" : "border-line")} style={{ opacity: p }}>
      <p className={cx("font-mono leading-[1.2] tracking-[0.09em] text-muted uppercase", dense ? "text-[2.7cqw]" : "text-[3.2cqw]")}>{name}</p>
      <div className="flex min-w-0 items-baseline gap-[2cqw] text-right">{children}</div>
    </div>
  );
}

/** A row's figure, in the serif. */
export function Val({ children, className, dense = false }: { children: ReactNode; className?: string; dense?: boolean }) {
  return <p className={cx("font-display leading-none tabular-nums", dense ? "text-[6.2cqw]" : "text-[8.6cqw]", className)}>{children}</p>;
}

/** A row's secondary note beside the figure. */
export function Aside({ children }: { children: ReactNode }) {
  return <p className="text-[3.7cqw] leading-none text-muted">{children}</p>;
}

/** Everything pinned to the foot of the slide. */
export function Foot({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div data-foot className={cx("mt-auto pt-[3cqw]", className)}>
      {children}
    </div>
  );
}

/** A quiz receipt in one line: what they said, what the trades show, and a stamp for whether the two agree. */
export function QuizReceipt({ said, did, matches, at = 0 }: { said: string; did: string; matches: boolean; at?: number }) {
  const stamp = usePhase(at + 600, 300);
  return (
    <Fade at={at} className="flex items-center justify-between gap-[3cqw] border-t border-line bg-ink pt-[2.4cqw]">
      <p className="text-[4.1cqw] leading-[1.3]">
        <span className="text-muted">{said}</span> <span className="font-semibold">{did}</span>
      </p>
      <p className={cx("shrink-0 border border-paper px-[1.6cqw] py-[0.8cqw] font-mono text-[2.6cqw] leading-none font-medium tracking-[0.09em] uppercase", matches ? "bg-paper text-ink" : "text-paper")} style={{ opacity: stamp }}>
        {matches ? "Checks out" : "Not quite"}
      </p>
    </Fade>
  );
}

export { CountUp };
