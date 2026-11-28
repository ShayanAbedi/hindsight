"use client";

import { memo, useMemo } from "react";
import type { Coverage } from "@/lib/contracts";
import type { SlideProps } from "./types";
import { formatCount, monthName, periodLabel, plural, shortDate } from "./format";
import { CountUp, Headline, Reveal, SlideFrame } from "./primitives";
import { usePhase } from "./time";

const pad = (n: number) => String(n).padStart(2, "0");

/** One month as a 7-column grid of days, Sunday first. Static: only its wrapper animates. */
const MonthGrid = memo(function MonthGrid({
  year,
  month,
  counts,
  max,
  coverage,
  highlight,
}: {
  year: number;
  month: number;
  counts: Map<string, number>;
  max: number;
  coverage: Coverage;
  highlight: boolean;
}) {
  const lead = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return (
    <div>
      <p className={`mb-[1cqw] font-mono text-[2.6cqw] font-bold tracking-[0.08em] uppercase ${highlight ? "text-(--accent)" : "text-muted"}`}>
        {monthName(month, "short")}
      </p>
      <div className="grid grid-cols-7 gap-[0.4cqw]">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`lead-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const iso = `${year}-${pad(month + 1)}-${pad(i + 1)}`;
          const trades = counts.get(iso) ?? 0;
          const covered = iso >= coverage.start && iso <= coverage.end;
          if (trades > 0) {
            return <span key={iso} className="aspect-square bg-(--accent)" style={{ opacity: 0.4 + 0.6 * (trades / max) }} />;
          }
          return <span key={iso} className={covered ? "aspect-square bg-paper/12" : "aspect-square border border-paper/10"} />;
        })}
      </div>
    </div>
  );
});

function Month(props: Parameters<typeof MonthGrid>[0] & { at: number }) {
  const p = usePhase(props.at, 380);
  return (
    <div style={{ opacity: p, transform: `scale(${0.92 + 0.08 * p})` }}>
      <MonthGrid {...props} />
    </div>
  );
}

/** A 12-month calendar of trade days, the busiest month and the busiest day. */
export function YearPicture({ summary, accent }: SlideProps) {
  const yp = summary.yearPicture!;
  const counts = useMemo(() => new Map(yp.days.map((d) => [d.date, d.trades])), [yp.days]);
  const max = Math.max(1, ...yp.days.map((d) => d.trades));

  return (
    <SlideFrame accent={accent} eyebrow={`Trade days · ${periodLabel(summary.coverage)}`}>
      <Headline at={0}>
        You traded on <span className="text-(--accent)"><CountUp value={yp.tradingDays} at={150} dur={1000} /></span> {plural(yp.tradingDays, "day")}.
      </Headline>

      <div className="mt-[6cqw] grid grid-cols-4 gap-x-[3.2cqw] gap-y-[3.4cqw]">
        {Array.from({ length: 12 }, (_, m) => (
          <Month
            key={m}
            at={500 + m * 110}
            year={summary.year}
            month={m}
            counts={counts}
            max={max}
            coverage={summary.coverage}
            highlight={m === yp.busiestMonth.month}
          />
        ))}
      </div>

      <div className="mt-[7cqw] grid grid-cols-2 gap-[5cqw] border-t border-line pt-[4cqw]">
        <Reveal at={2300}>
          <p className="font-mono text-[2.8cqw] tracking-[0.12em] text-muted uppercase">Busiest month</p>
          <p className="mt-[1cqw] font-display text-[6.6cqw] leading-none font-black tracking-[-0.03em] text-(--accent)">
            {monthName(yp.busiestMonth.month)}
          </p>
          <p className="mt-[1cqw] font-mono text-[3.4cqw] text-paper/70">
            {formatCount(yp.busiestMonth.trades)} {plural(yp.busiestMonth.trades, "trade")}
          </p>
        </Reveal>
        <Reveal at={2600}>
          <p className="font-mono text-[2.8cqw] tracking-[0.12em] text-muted uppercase">Busiest day</p>
          <p className="mt-[1cqw] font-display text-[6.6cqw] leading-none font-black tracking-[-0.03em]">{shortDate(yp.busiestDay.date)}</p>
          <p className="mt-[1cqw] font-mono text-[3.4cqw] text-paper/70">
            {formatCount(yp.busiestDay.trades)} {plural(yp.busiestDay.trades, "trade")}
          </p>
        </Reveal>
      </div>
    </SlideFrame>
  );
}
