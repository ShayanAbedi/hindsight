"use client";

import { MOMENTS } from "@/lib/moments";
import type { SlideProps } from "./types";
import { momentText, shortDate } from "./format";
import { Body, Headline, Reveal, SlideFrame, TickerTape } from "./primitives";
import { usePhase } from "./time";

function Digit({ d, at }: { d: string; at: number }) {
  const p = usePhase(at, 600);
  return (
    <span className="inline-block overflow-hidden align-bottom">
      <span className="inline-block" style={{ transform: `translateY(${(1 - p) * 100}%)` }}>
        {d}
      </span>
    </span>
  );
}

export function Opener({ summary, accent }: SlideProps) {
  const { coverage, opener, mode } = summary;
  const tape = (summary.topTickers ?? summary.holdings?.top ?? []).map((t) => t.symbol);
  const anchor = opener.variant === "rookie" && opener.firstMomentAfterStart ? momentText(MOMENTS[opener.firstMomentAfterStart]) : null;

  return (
    <SlideFrame
      accent={accent}
      eyebrow="Recap · 2026"
      footer={tape.length > 0 && <TickerTape symbols={tape} period={20000} className="-mx-[7cqw] border-y border-line py-[2.2cqw] text-[5cqw] text-paper/35" />}
    >
      <Headline at={0} className="text-[10cqw]">
        {coverage.showSince ? `Since ${shortDate(coverage.start)},` : "Your"}
      </Headline>
      <p className="font-display text-[34cqw] leading-[0.82] font-black tracking-[-0.06em] whitespace-nowrap text-(--accent)" aria-label="2026">
        {"2026".split("").map((d, i) => (
          <Digit key={i} d={d} at={200 + i * 120} />
        ))}
      </p>
      <Body at={1100} className="mt-[6cqw] max-w-[78cqw] text-[5.6cqw]">
        {mode === "trades" ? "Every trade you made, played back in about a minute." : "What you held, what it paid you, and how you sat through the scary days."}
      </Body>
      {anchor && (
        <Reveal at={1800} as="p" className="mt-[4cqw] max-w-[78cqw] font-mono text-[3.8cqw] leading-[1.4] text-paper/60">
          {anchor.title
            ? `You got here just before ${anchor.title.charAt(0).toLowerCase()}${anchor.title.slice(1)}. Good timing?`
            : `You got here just before ${anchor.date}. Good timing?`}
        </Reveal>
      )}
    </SlideFrame>
  );
}
