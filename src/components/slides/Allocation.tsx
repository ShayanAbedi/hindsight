"use client";

import type { SlideProps } from "./types";
import { KIND_LABEL } from "./Holdings";
import { Big, CountUp, Headline, Reveal, SlideFrame } from "./primitives";
import { usePhase } from "./time";

/** One accent: the biggest slice gets it, the rest step down in paper. */
const SHADES = ["bg-(--accent)", "bg-paper/70", "bg-paper/45", "bg-paper/28", "bg-paper/16", "bg-paper/10", "bg-paper/6"];

export function Allocation({ summary, accent }: SlideProps) {
  const slices = [...summary.allocation!.slices].sort((a, b) => b.weightPct - a.weightPct);
  const top = slices[0];
  const grow = usePhase(1200, 1000);
  const label = top ? KIND_LABEL[top.kind] : null;

  return (
    <SlideFrame accent={accent} eyebrow="Allocation · right now">
      <Headline at={0}>{top?.kind === "cash" ? "Mostly sitting in" : "Mostly"}</Headline>
      {top && (
        <>
          <Big text={`${top.weightPct}%`} max={46} className="mt-[1cqw]">
            <CountUp value={top.weightPct} at={200} dur={1000} format={(n) => `${Math.round(n)}%`} />
          </Big>
          <Reveal at={700} className="font-display text-[12cqw] leading-none font-black tracking-[-0.04em]">
            {label!.many}.
          </Reveal>
        </>
      )}

      <div className="mt-[9cqw] flex h-[9cqw] w-full gap-[0.6cqw] overflow-hidden">
        {slices.map((s, i) => (
          <div key={s.kind} className={`h-full ${SHADES[i] ?? SHADES.at(-1)}`} style={{ width: `${s.weightPct * grow}%` }} />
        ))}
      </div>

      <ul className="mt-[5cqw] flex flex-col gap-[2cqw]">
        {slices.map((s, i) => (
          <Reveal key={s.kind} at={1600 + i * 180} as="li" className="flex items-center justify-between border-b border-line pb-[2cqw]">
            <span className="flex items-center gap-[2.4cqw] text-[4.8cqw]">
              <span className={`inline-block size-[3cqw] ${SHADES[i] ?? SHADES.at(-1)}`} />
              {KIND_LABEL[s.kind].many.charAt(0).toUpperCase() + KIND_LABEL[s.kind].many.slice(1)}
            </span>
            <span className="font-mono text-[4.6cqw] tabular-nums">{s.weightPct}%</span>
          </Reveal>
        ))}
      </ul>
    </SlideFrame>
  );
}
