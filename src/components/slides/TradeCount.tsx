"use client";

import type { SlideProps } from "./types";
import { formatCount, periodLabel, plural } from "./format";
import { Big, CountUp, Headline, Reveal, SlideFrame, Stat, TickerTape } from "./primitives";
import { usePhase } from "./time";

export function TradeCount({ summary, accent }: SlideProps) {
  const tc = summary.tradeCount!;
  const tape = (summary.topTickers ?? []).map((t) => t.symbol);
  const buyPct = tc.trades > 0 ? (tc.buys / tc.trades) * 100 : 0;
  const split = usePhase(1500, 900);

  return (
    <SlideFrame
      accent={accent}
      eyebrow={`Trades · ${periodLabel(summary.coverage)}`}
      footer={tape.length > 0 && <TickerTape symbols={tape} className="-mx-[7cqw] border-y border-line py-[2.2cqw] text-[5cqw] text-paper/35" />}
    >
      <Headline at={0}>You made</Headline>
      <Big text={formatCount(tc.trades)} max={50} className="mt-[2cqw]">
        <CountUp value={tc.trades} at={200} dur={1500} />
      </Big>
      <Reveal at={900} className="font-display text-[13cqw] leading-none font-black tracking-[-0.04em]">
        {plural(tc.trades, "trade")}.
      </Reveal>

      <Reveal at={1400} className="mt-[9cqw]">
        <div className="flex h-[3.2cqw] w-full overflow-hidden bg-line">
          <div className="h-full bg-(--accent)" style={{ width: `${buyPct * split}%` }} />
          <div className="h-full bg-paper/50" style={{ width: `${(100 - buyPct) * split}%` }} />
        </div>
      </Reveal>

      <div className="mt-[6cqw] grid grid-cols-3 gap-[4cqw]">
        <Stat label={plural(tc.buys, "Buy")} at={1900} accent>
          <CountUp value={tc.buys} at={1900} dur={900} />
        </Stat>
        <Stat label={plural(tc.sells, "Sell")} at={2100}>
          <CountUp value={tc.sells} at={2100} dur={900} />
        </Stat>
        <Stat label={plural(tc.tickers, "Ticker")} at={2300}>
          <CountUp value={tc.tickers} at={2300} dur={900} />
        </Stat>
      </div>

      {tc.otherCurrencyTrades > 0 && (
        <Reveal at={2800} as="p" className="mt-[5cqw] text-[3.6cqw] text-muted">
          Includes {formatCount(tc.otherCurrencyTrades)} {plural(tc.otherCurrencyTrades, "trade")} in other currencies.
        </Reveal>
      )}
    </SlideFrame>
  );
}
