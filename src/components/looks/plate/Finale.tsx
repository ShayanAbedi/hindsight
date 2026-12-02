"use client";

import type { RecapSummary } from "@/lib/contracts";
import { formatCount, monthName, periodLabel, plural } from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { usePhase } from "@/components/slides/time";
import { Body, Fade, Foot, Frame, fitWords } from "./primitives";
import { bestLine, cardStates, rankLine, recapNumber } from "./card";
import { TraderCardView } from "./TraderCard";

/** The first build's three figures, for a summary that has no Trader Card yet. */
function legacyStats(s: RecapSummary): { label: string; value: string; mono?: boolean }[] {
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

/**
 * The finale: the archetype and the roast, the finished Trader Card (any line
 * still blank fills in here), trader age, and the rank or the recap number.
 */
export function Finale({ summary, demo, slideId }: SlideProps) {
  const name = summary.archetype.name;
  const card = summary.card;
  const fill = usePhase(1500, 1300);
  const rank = rankLine(summary.rank);
  const stats = card ? [] : legacyStats(summary);

  return (
    <Frame label={`Your archetype · ${periodLabel(summary.coverage)}`} summary={summary} slideId={slideId} top>
      <Fade at={100} as="h2" className="mt-[3.4cqw] font-display leading-[0.94] tracking-[-0.015em] text-balance" style={{ fontSize: `${fitWords(name, 15.5)}cqw` }}>
        {name}
      </Fade>
      <Body at={700} className="mt-[2.8cqw] text-[4.1cqw]">
        {summary.roast.text}
      </Body>

      {card && (
        <Fade at={1200} className="my-auto py-[3.4cqw]">
          <TraderCardView card={card} year={summary.year} rank={summary.rank} states={cardStates(summary, slideId)} fill={fill} marked={[bestLine(card, summary.rank)]} />
        </Fade>
      )}

      <Foot className={card ? "!mt-0 !pt-0" : undefined}>
        <div className="flex border-t border-paper bg-ink pt-[2cqw]">
          {summary.traderAge && (
            <Fade at={2500} className="w-[26cqw] shrink-0">
              <p className="font-mono text-[2.4cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">Trader age</p>
              <p className="mt-[1cqw] font-display text-[8.4cqw] leading-none tabular-nums">{summary.traderAge.age}</p>
            </Fade>
          )}
          {summary.rank && (
            <Fade at={2700} className="min-w-0 flex-1">
              <p className="font-mono text-[2.4cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">{rank ? "Where you stand" : "Recap number"}</p>
              <p className={rank ? "mt-[1.2cqw] font-display text-[5.6cqw] leading-[1.05]" : "mt-[1cqw] font-display text-[8.4cqw] leading-none tabular-nums"}>{rank ? `${rank.charAt(0).toUpperCase()}${rank.slice(1)}.` : recapNumber(summary.rank)}</p>
            </Fade>
          )}
          {stats.map((s, i) => (
            <Fade key={s.label} at={2500 + i * 150} className="min-w-0 flex-1">
              <p className="font-mono text-[2.4cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">{s.label}</p>
              <p className={s.mono ? "mt-[1.2cqw] truncate font-mono text-[5cqw] leading-[1.2] font-medium" : "mt-[1cqw] truncate font-display text-[7.2cqw] leading-none tabular-nums"}>{s.value}</p>
            </Fade>
          ))}
        </div>
        {(demo || summary.coverage.showSince) && (
          <Fade at={2900} className="mt-[2.6cqw] flex items-center justify-between font-mono text-[2.5cqw] leading-none tracking-[0.09em] text-muted uppercase">
            {demo ? <span className="border border-paper bg-ink px-[1.6cqw] py-[0.9cqw] text-paper">Sample data</span> : <span />}
            {summary.coverage.showSince && <span>Data {periodLabel(summary.coverage)}</span>}
          </Fade>
        )}
      </Foot>
    </Frame>
  );
}
