"use client";

import type { RecapSummary } from "@/lib/contracts";
import type { SlideProps } from "./types";
import { fitSize, formatCount, monthName, periodLabel, plural } from "./format";
import { Reveal, SlideFrame, Ticker } from "./primitives";
import { usePhase } from "./time";

function finaleStats(s: RecapSummary): { label: string; value: string; mono?: boolean }[] {
  if (s.mode === "trades" && s.tradeCount) {
    const stats: { label: string; value: string; mono?: boolean }[] = [
      { label: plural(s.tradeCount.trades, "Trade"), value: formatCount(s.tradeCount.trades) },
    ];
    const top = s.topTickers?.[0]?.symbol;
    if (top) stats.push({ label: "Top ticker", value: top, mono: true });
    if (s.yearPicture) stats.push({ label: "Busiest", value: monthName(s.yearPicture.busiestMonth.month, "short") });
    return stats;
  }
  const stats: { label: string; value: string; mono?: boolean }[] = [];
  if (s.holdings) stats.push({ label: plural(s.holdings.positions, "Position"), value: formatCount(s.holdings.positions) });
  if (s.holdings?.biggest) stats.push({ label: "Biggest", value: s.holdings.biggest.symbol, mono: true });
  if (s.dividends) stats.push({ label: plural(s.dividends.payments, "Payout"), value: formatCount(s.dividends.payments) });
  return stats;
}

function NameWord({ word, at, mono }: { word: string; at: number; mono: boolean }) {
  const p = usePhase(at, 500);
  return (
    <span className="inline-block overflow-hidden pb-[0.06em] align-bottom">
      <span className={mono ? "inline-block font-mono tracking-[-0.05em]" : "inline-block"} style={{ transform: `translateY(${(1 - p) * 105}%)` }}>
        {word}
      </span>
    </span>
  );
}

export function Finale({ summary, demo, accent }: SlideProps) {
  const words = summary.archetype.name.split(" ");
  // Size the name by its widest word; wide letters (m, w) count for one and a half.
  const widest = words.reduce((a, w) => Math.max(a, w.length + 0.5 * (w.match(/[mwMW]/g)?.length ?? 0)), 0);
  const size = fitSize("x".repeat(Math.ceil(widest)), 21, 92);
  const stats = finaleStats(summary);
  const rule = usePhase(200, 900);

  return (
    <SlideFrame
      accent={accent}
      eyebrow={`Your archetype · ${periodLabel(summary.coverage)}`}
      footer={
        <div className="flex items-end justify-between gap-[3cqw]">
          {demo ? (
            <Reveal at={2600} className="border border-paper/40 px-[2.4cqw] py-[1.2cqw] font-mono text-[2.8cqw] tracking-[0.14em] text-paper/70 uppercase">
              Sample data
            </Reveal>
          ) : (
            <span />
          )}
          {summary.coverage.showSince && (
            <Reveal at={2600} className="font-mono text-[2.8cqw] tracking-[0.14em] text-muted uppercase">
              Data {periodLabel(summary.coverage)}
            </Reveal>
          )}
        </div>
      }
    >
      <h2 className="font-display leading-[0.9] font-black tracking-[-0.045em] text-(--accent)" style={{ fontSize: `${size}cqw` }}>
        {words.map((w, i) => (
          <span key={i}>
            <NameWord word={w} at={250 + i * 160} mono={!!summary.archetype.ticker && w === summary.archetype.ticker} />
            {i < words.length - 1 && " "}
          </span>
        ))}
      </h2>

      <div className="mt-[6cqw] h-[0.8cqw] origin-left bg-(--accent)" style={{ transform: `scaleX(${rule})` }} />

      <Reveal at={1300} as="blockquote" className="mt-[6cqw] font-display text-[6.2cqw] leading-[1.22] font-semibold text-pretty">
        “{summary.roast.text}”
      </Reveal>

      {stats.length > 0 && (
        <div className="mt-[8cqw] grid grid-cols-3 gap-[3cqw] border-t border-line pt-[4cqw]">
          {stats.map((s, i) => (
            <Reveal key={s.label} at={2100 + i * 150} className="min-w-0">
              <p className="font-mono text-[2.8cqw] tracking-[0.12em] text-muted uppercase">{s.label}</p>
              <p className="mt-[1cqw] truncate text-[7cqw] leading-none font-black">
                {s.mono ? <Ticker symbol={s.value} /> : <span className="font-display tracking-[-0.03em]">{s.value}</span>}
              </p>
            </Reveal>
          ))}
        </div>
      )}
    </SlideFrame>
  );
}
