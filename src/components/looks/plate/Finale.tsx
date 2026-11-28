"use client";

import type { RecapSummary } from "@/lib/contracts";
import { formatCount, monthName, periodLabel, plural } from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { phase, useSlideTime } from "@/components/slides/time";
import { Body, Fade, Frame, GrowingPiecePlate, fitWords, two } from "./primitives";

function finaleStats(s: RecapSummary): { label: string; value: string; mono?: boolean }[] {
  if (s.mode === "trades" && s.tradeCount) {
    const stats: { label: string; value: string; mono?: boolean }[] = [{ label: plural(s.tradeCount.trades, "Trade"), value: formatCount(s.tradeCount.trades) }];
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

/** The finale: the whole piece as the final plate, titled with the archetype, the roast beneath. */
export function Finale({ summary, demo, piece }: SlideProps) {
  const time = useSlideTime();
  const stats = finaleStats(summary);
  const name = summary.archetype.name;
  const tiles = piece.tiles.length;
  // The tiles settle in one after another, in the order the slides laid them.
  const each = Math.min(140, 1500 / Math.max(1, tiles));

  return (
    <Frame label={`Your archetype · ${periodLabel(summary.coverage)}`}>
      <div className="h-[3.4cqw] shrink-0" />
      <GrowingPiecePlate
          piece={piece}
          min={48}
          max={86}
          reveal={(_tile, i) => phase(time, 150 + i * each, 450)}
          title={`Your piece, complete: ${name}`}
          caption={
            <>
              <span>
                Pl. {two(tiles)} of {two(tiles)} · <span className="text-paper">complete</span>
              </span>
              {demo && <span className="border border-paper bg-ink px-[0.6em] py-[0.3em] leading-none text-paper">Sample data</span>}
            </>
          }
        />

      <Fade at={1700} as="h2" className="mt-[3.2cqw] font-display leading-[0.94] tracking-[-0.015em] text-balance" style={{ fontSize: `${fitWords(name, 15.5)}cqw` }}>
        {name}
      </Fade>
      <Body at={2300} className="mt-[2.8cqw] mb-[3.4cqw] text-[4.1cqw]">
        {summary.roast.text}
      </Body>

      {stats.length > 0 && (
        <div className="mt-auto flex shrink-0 border-t border-paper bg-ink pt-[2cqw]">
          {stats.map((s, i) => (
            <Fade key={s.label} at={2700 + i * 150} className="min-w-0 flex-1">
              <p className="font-mono text-[2.4cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">{s.label}</p>
              <p className={s.mono ? "mt-[1.2cqw] truncate font-mono text-[5cqw] leading-[1.2] font-medium" : "mt-[1cqw] truncate font-display text-[7.2cqw] leading-none tabular-nums"}>{s.value}</p>
            </Fade>
          ))}
        </div>
      )}
    </Frame>
  );
}
