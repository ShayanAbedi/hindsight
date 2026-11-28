"use client";

import { memo } from "react";
import type { SlideProps } from "./types";
import { formatCount } from "./format";
import { Big, CountUp, Headline, Reveal, SlideFrame } from "./primitives";
import { usePhase } from "./time";

const COLUMNS = 40;

/** One dot per company, up to 520; drawn once and uncovered by a clip so each frame touches one style. */
const Dots = memo(function Dots({ count }: { count: number }) {
  return (
    <div className="grid gap-[0.75cqw]" style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={i === 0 ? "aspect-square rounded-full bg-(--accent)" : "aspect-square rounded-full bg-paper/55"} />
      ))}
    </div>
  );
});

export function Lookthrough({ summary, accent }: SlideProps) {
  const lt = summary.lookthrough!;
  const dots = Math.min(lt.companies, 520);
  const fill = usePhase(1300, 1800);

  return (
    <SlideFrame accent={accent} eyebrow="Look-through">
      <Headline at={0}>One ticker.</Headline>
      <Big text={lt.symbol} mono max={34} className="mt-[3cqw]" />
      <Reveal at={800} as="p" className="mt-[5cqw] font-display text-[8.4cqw] leading-[1.05] font-extrabold tracking-[-0.02em]">
        About <span className="text-(--accent)"><CountUp value={lt.companies} at={1300} dur={1800} format={(n) => formatCount(n)} /></span> companies inside it.
      </Reveal>
      <div aria-hidden className="mt-[7cqw]" style={{ clipPath: `inset(0 0 ${(1 - fill) * 100}% 0)` }}>
        <Dots count={dots} />
      </div>
    </SlideFrame>
  );
}
