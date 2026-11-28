"use client";

import type { CSSProperties, ElementType, ReactNode } from "react";
import { THEME, type Accent } from "@/lib/theme";
import { fitSize, formatMoney } from "./format";
import { usePhase, useSlideTime } from "./time";

/**
 * Building blocks for slides. Sizes are in cqw (percent of the stage width),
 * so a slide scales from a full-screen phone down to the landing page embed.
 * A 9:16 stage is about 178cqw tall; slides are laid out to fit that.
 */

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

export function SlideFrame({
  accent,
  eyebrow,
  children,
  footer,
  className,
}: {
  accent: Accent;
  eyebrow?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className="slide-ground absolute inset-0 flex flex-col px-[7cqw] pt-[17cqw] pb-[9cqw]"
      style={{ "--accent": THEME.color[accent] } as CSSProperties}
    >
      {eyebrow != null && <Eyebrow>{eyebrow}</Eyebrow>}
      <div className={cx("flex min-h-0 flex-1 flex-col justify-center", className)}>{children}</div>
      {footer != null && <div className="mt-[4cqw]">{footer}</div>}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  const p = usePhase(0, 400);
  return (
    <p
      className="flex items-center gap-[2cqw] font-mono text-[3.4cqw] font-medium tracking-[0.14em] text-muted uppercase"
      style={{ opacity: p }}
    >
      <span className="inline-block size-[2cqw] bg-(--accent)" aria-hidden />
      {children}
    </p>
  );
}

/** Fades and lifts its children in, starting `at` ms into the slide. */
export function Reveal({
  at = 0,
  dur = 550,
  children,
  className,
  as: Tag = "div",
  from = 5,
}: {
  at?: number;
  dur?: number;
  children: ReactNode;
  className?: string;
  as?: ElementType;
  /** Starting offset in cqw. */
  from?: number;
}) {
  const p = usePhase(at, dur);
  return (
    <Tag className={className} style={{ opacity: p, transform: p < 1 ? `translateY(${(1 - p) * from}cqw)` : undefined }}>
      {children}
    </Tag>
  );
}

/** A number that counts up from zero, driven by the player clock. */
export function CountUp({
  value,
  at = 0,
  dur = 1100,
  format = (n) => Math.round(n).toLocaleString("en-US"),
}: {
  value: number;
  at?: number;
  dur?: number;
  format?: (n: number) => string;
}) {
  const p = usePhase(at, dur);
  const shown = p >= 1 ? value : value * p;
  return (
    <>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden className="tabular-nums">
        {format(shown)}
      </span>
    </>
  );
}

/** A very large numeral or word in the slide's accent, shrunk to fit one line. */
export function Big({
  text,
  children,
  max = 40,
  className,
  mono = false,
  budget,
}: {
  /** The final text, used to size the line. */
  text: string;
  children?: ReactNode;
  max?: number;
  className?: string;
  mono?: boolean;
  budget?: number;
}) {
  return (
    <p
      className={cx(
        "leading-[0.86] whitespace-nowrap text-(--accent)",
        mono ? "font-mono font-bold tracking-[-0.04em]" : "font-display font-black tracking-[-0.045em]",
        className,
      )}
      style={{ fontSize: `${fitSize(text, max, budget)}cqw` }}
    >
      {children ?? text}
    </p>
  );
}

export function Headline({ children, className, at = 150 }: { children: ReactNode; className?: string; at?: number }) {
  return (
    <Reveal at={at} as="h2" className={cx("font-display text-[8.4cqw] leading-[1.02] font-extrabold tracking-[-0.02em] text-balance", className)}>
      {children}
    </Reveal>
  );
}

export function Body({ children, className, at = 700 }: { children: ReactNode; className?: string; at?: number }) {
  return (
    <Reveal at={at} as="p" className={cx("text-[4.6cqw] leading-[1.3] text-paper/80 text-pretty", className)}>
      {children}
    </Reveal>
  );
}

export function Ticker({ symbol, className }: { symbol: string; className?: string }) {
  return <span className={cx("font-mono font-bold tracking-[-0.02em]", className)}>{symbol}</span>;
}

/** A small labelled figure: "BUYS / 139". */
export function Stat({ label, children, at = 0, accent = false }: { label: string; children: ReactNode; at?: number; accent?: boolean }) {
  return (
    <Reveal at={at} className="min-w-0">
      <p className="font-mono text-[2.9cqw] tracking-[0.12em] text-muted uppercase">{label}</p>
      <p className={cx("mt-[0.8cqw] font-display text-[9cqw] leading-none font-black tracking-[-0.03em] tabular-nums", accent && "text-(--accent)")}>
        {children}
      </p>
    </Reveal>
  );
}

/** A horizontal bar that grows to `pct` of its track. */
export function Bar({ pct, at = 0, dur = 900, className, dim = false }: { pct: number; at?: number; dur?: number; className?: string; dim?: boolean }) {
  const p = usePhase(at, dur);
  return (
    <div className={cx("h-[2.2cqw] w-full overflow-hidden bg-line/70", className)}>
      <div
        className={cx("h-full origin-left", dim ? "bg-paper/45" : "bg-(--accent)")}
        style={{ width: `${Math.max(0, Math.min(100, pct))}%`, transform: `scaleX(${p})` }}
      />
    </div>
  );
}

/**
 * A strip of tickers sliding left, clock-driven: it stops when the player
 * pauses and stands still under reduced motion.
 */
export function TickerTape({
  symbols,
  period = 16000,
  className,
  reverse = false,
}: {
  symbols: string[];
  /** ms for one full loop. */
  period?: number;
  className?: string;
  reverse?: boolean;
}) {
  const { t, reduced } = useSlideTime();
  if (symbols.length === 0) return null;
  const items = Array.from({ length: Math.max(2, Math.ceil(12 / symbols.length)) }, () => symbols).flat();
  const loop = reduced ? 0 : (t % period) / period;
  const shift = (reverse ? -50 + loop * 50 : -loop * 50).toFixed(3);
  return (
    <div aria-hidden className={cx("overflow-hidden whitespace-nowrap", className)}>
      <div className="inline-flex" style={{ transform: `translateX(${shift}%)` }}>
        {[0, 1].map((copy) => (
          <span key={copy} className="inline-flex">
            {items.map((s, i) => (
              <span key={`${copy}-${i}`} className="px-[2.4cqw] font-mono font-bold">
                {s}
                <span className="pl-[2.4cqw] text-(--accent)">▲</span>
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/** A private figure with its currency code, counting up. */
export function Money({ amount, currency, at = 0, dur = 1200 }: { amount: number; currency: string | null; at?: number; dur?: number }) {
  const final = formatMoney(amount, currency);
  return (
    <span className="inline-flex items-baseline gap-[1.6cqw]">
      <CountUp value={amount} at={at} dur={dur} format={(n) => formatMoney(n, currency).text} />
      {final.code && <span className="font-mono text-[0.3em] font-bold tracking-normal text-paper/70">{final.code}</span>}
    </span>
  );
}

/** Marks a dollar figure as private to the person's own recap. */
export function PrivateNote({ at = 0, children = "Only you see this number." }: { at?: number; children?: ReactNode }) {
  return (
    <Reveal at={at} className="inline-flex items-center gap-[1.8cqw] border border-line px-[2.4cqw] py-[1.4cqw] font-mono text-[2.9cqw] tracking-[0.08em] text-muted uppercase">
      <svg viewBox="0 0 12 14" className="h-[3cqw] w-auto fill-current" aria-hidden>
        <path d="M6 0a4 4 0 0 0-4 4v2H1a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1V4a4 4 0 0 0-4-4Zm-2.5 4a2.5 2.5 0 0 1 5 0v2h-5V4Z" />
      </svg>
      {children}
    </Reveal>
  );
}

/** A quiz receipt: what they said, what the data shows, stamped. */
export function Receipt({ said, did, matches, at = 0 }: { said: string; did: string; matches: boolean; at?: number }) {
  const stamp = usePhase(at + 650, 260);
  return (
    <Reveal at={at} className="relative border border-dashed border-paper/35 bg-panel/80 px-[4.4cqw] pt-[3.6cqw] pb-[4cqw]">
      <p className="font-mono text-[2.8cqw] tracking-[0.14em] text-muted uppercase">Quiz receipt</p>
      <p className="mt-[1.8cqw] text-[4.4cqw] leading-[1.25] text-paper/75">{said}</p>
      <p className="mt-[0.6cqw] font-display text-[5.6cqw] leading-[1.1] font-extrabold">{did}</p>
      <span
        className={cx(
          "absolute -top-[3cqw] right-[3cqw] border-2 px-[2cqw] py-[0.8cqw] font-mono text-[2.8cqw] font-bold tracking-[0.1em] uppercase",
          matches ? "border-(--accent) text-(--accent)" : "border-paper text-paper",
        )}
        style={{ opacity: stamp, transform: `rotate(-6deg) scale(${1.6 - 0.6 * stamp})`, background: THEME.color.ink }}
      >
        {matches ? "Checks out" : "Not quite"}
      </span>
    </Reveal>
  );
}
