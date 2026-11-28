"use client";

import type { SlideProps } from "./types";
import { formatCount, numberWord, periodLabel, plural } from "./format";
import { Headline, Ticker } from "./primitives";
import { SlideFrame } from "./primitives";
import { usePhase } from "./time";

const STEP = 650;

/** Countdown: number five appears first at the bottom, number one lands last. */
export function TopTickers({ summary, accent }: SlideProps) {
  const top = summary.topTickers!.slice(0, 5);
  const n = top.length;

  return (
    <SlideFrame accent={accent} eyebrow={`Top tickers · ${periodLabel(summary.coverage)}`}>
      <Headline at={0}>Your top {numberWord(n)}</Headline>
      <ol className="mt-[6cqw] flex flex-col">
        {top.map((t, i) => (
          <Row key={t.symbol} rank={i + 1} symbol={t.symbol} trades={t.trades} share={t.sharePct} at={500 + (n - 1 - i) * STEP} />
        ))}
      </ol>
    </SlideFrame>
  );
}

function Row({ rank, symbol, trades, share, at }: { rank: number; symbol: string; trades: number; share: number; at: number }) {
  const p = usePhase(at, 450);
  const first = rank === 1;
  return (
    <li
      className={`flex items-end gap-[3cqw] border-b border-line ${first ? "pt-[1cqw] pb-[3cqw]" : "py-[2.6cqw]"}`}
      style={{ opacity: p, transform: `translateX(${(1 - p) * -6}cqw)` }}
    >
      <span className={`w-[7cqw] font-mono tabular-nums ${first ? "text-[5cqw] text-(--accent)" : "text-[4cqw] text-muted"}`}>{rank}</span>
      <Ticker symbol={symbol} className={first ? "flex-1 text-[19cqw] leading-[0.9] text-(--accent)" : "flex-1 text-[8.4cqw] leading-none"} />
      <span className="text-right">
        <span className={`block font-display font-black tabular-nums ${first ? "text-[8cqw]" : "text-[5.4cqw]"} leading-none`}>{formatCount(trades)}</span>
        <span className="block font-mono text-[2.7cqw] tracking-[0.1em] text-muted uppercase">
          {plural(trades, "trade")} · {share}%
        </span>
      </span>
    </li>
  );
}
