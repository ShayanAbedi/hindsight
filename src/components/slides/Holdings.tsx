"use client";

import type { InstrumentKind } from "@/lib/contracts";
import type { SlideProps } from "./types";
import { formatCount, plural } from "./format";
import { Bar, Big, Body, CountUp, Headline, Reveal, SlideFrame, Ticker } from "./primitives";
import { usePhase } from "./time";

export const KIND_LABEL: Record<InstrumentKind | "cash", { one: string; many: string }> = {
  stock: { one: "stock", many: "stocks" },
  etf: { one: "ETF", many: "ETFs" },
  option: { one: "option", many: "options" },
  crypto: { one: "crypto", many: "crypto" },
  fund: { one: "fund", many: "funds" },
  other: { one: "other", many: "other" },
  cash: { one: "cash", many: "cash" },
};

export function Holdings({ summary, accent }: SlideProps) {
  const h = summary.holdings!;
  const top = h.top.slice(0, 5);
  const max = Math.max(...top.map((t) => t.weightPct), 1);
  const otherCurrency = (h.otherCurrencyPositions ?? 0) > 0 && summary.currency != null;

  return (
    <SlideFrame accent={accent} eyebrow="Holdings · right now">
      <Headline at={0}>You hold</Headline>
      <Big text={formatCount(h.positions)} max={40} className="mt-[1cqw]">
        <CountUp value={h.positions} at={200} dur={900} />
      </Big>
      <Reveal at={700} className="font-display text-[11cqw] leading-none font-black tracking-[-0.04em]">
        {plural(h.positions, "position")}.
      </Reveal>

      <ul className="mt-[7cqw] flex flex-col gap-[2.6cqw]">
        {top.map((t, i) => (
          <HoldingRow key={t.symbol} symbol={t.symbol} kind={t.kind} pct={t.weightPct} width={(t.weightPct / max) * 100} at={1100 + i * 220} first={i === 0} />
        ))}
      </ul>

      {(h.biggest || h.cashPct != null) && (
        <Body at={1100 + top.length * 220 + 300} className="mt-[6cqw]">
          {h.biggest && (
            <>
              <Ticker symbol={h.biggest.symbol} className="text-(--accent)" /> is {h.biggest.weightPct}% of {otherCurrency ? `your ${summary.currency} holdings` : "everything you hold"}.
            </>
          )}
          {h.cashPct != null && h.cashPct > 0 && ` ${h.cashPct}% is sitting in cash.`}
        </Body>
      )}
    </SlideFrame>
  );
}

function HoldingRow({ symbol, kind, pct, width, at, first }: { symbol: string; kind: InstrumentKind; pct: number; width: number; at: number; first: boolean }) {
  const p = usePhase(at, 500);
  return (
    <li style={{ opacity: p }} className="grid grid-cols-[18cqw_1fr_12cqw] items-center gap-[3cqw]">
      <Ticker symbol={symbol} className={first ? "text-[5.4cqw] text-(--accent)" : "text-[5.4cqw]"} />
      <div>
        <Bar pct={width} at={at} dim={!first} className="h-[2.6cqw]" />
        <p className="mt-[0.8cqw] font-mono text-[2.6cqw] tracking-[0.1em] text-muted uppercase">{KIND_LABEL[kind].one}</p>
      </div>
      <span className="text-right font-mono text-[4.4cqw] tabular-nums">{pct}%</span>
    </li>
  );
}
