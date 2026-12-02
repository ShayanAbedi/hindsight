import type { ReactNode } from "react";
import type { RecapSummary } from "@/lib/contracts";
import { compareCards, tallyText } from "@/lib/share/versus";
import { calendarMonths } from "./landingCalendar";
import "./Landing.css";

/**
 * The landing page's two figures, both drawn from the sample people and both
 * labelled as samples: a year of trades as a calendar, and two Trader Cards
 * head to head.
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Plate({ label, right, describe, children }: { label: string; right: ReactNode; describe: string; children: ReactNode }) {
  return (
    <figure aria-label={describe} className="border border-paper bg-panel">
      <figcaption className="flex items-baseline justify-between gap-3 border-b border-paper px-4 py-2.5 font-mono text-[0.68rem] tracking-[0.09em] uppercase">
        <span>{label}</span>
        <span className="text-muted">{right}</span>
      </figcaption>
      {children}
    </figure>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="px-4 py-3">
      <p className="font-mono text-[0.6rem] leading-tight tracking-[0.09em] text-muted uppercase">{label}</p>
      <p className="mt-1.5 font-display text-[2rem] leading-none tabular-nums">{children}</p>
    </div>
  );
}

/** A sample year: one bar on each day with a trade, and the year's five worst market days in the look's blue. */
export function YearPlate({ summary }: { summary: RecapSummary }) {
  const { yearPicture, worstDays, tradeCount } = summary;
  if (!yearPicture || !worstDays || !tradeCount) return null;
  const months = calendarMonths(
    summary.year,
    yearPicture.days.map((d) => d.date),
    worstDays.days.map((d) => d.date),
  );
  return (
    <Plate
      label="A sample year"
      right={summary.year}
      describe={`A sample year as a calendar: ${tradeCount.trades} trades on ${yearPicture.tradingDays} days, with the year's five worst market days marked.`}
    >
      <div aria-hidden className="px-4 py-3.5">
        {months.map((days, m) => (
          <div key={m} className="flex h-[1.32rem] items-center">
            <span className="w-9 font-mono text-[0.6rem] leading-none tracking-[0.07em] text-muted uppercase">{MONTHS[m]}</span>
            <div className="flex h-[0.95rem] flex-1 items-end">
              {days.map((mark, i) =>
                mark === "trade" || mark === "worst" ? (
                  <span
                    key={i}
                    className={`plate-fig-bar mx-px flex-1 ${mark === "worst" ? "h-full bg-(--plate-blue)" : "h-[68%] bg-paper"}`}
                    style={{ animationDelay: `${200 + m * 70 + i * 6}ms` }}
                  />
                ) : (
                  <span key={i} className={`mx-px h-px flex-1 ${mark === "quiet" ? "bg-line" : "bg-transparent"}`} />
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden className="grid grid-cols-3 divide-x divide-line border-t border-paper">
        <Stat label="Trades">{tradeCount.trades}</Stat>
        <Stat label="Days traded">{yearPicture.tradingDays}</Stat>
        <Stat label="Worst days bought">
          {worstDays.bought}
          <span className="text-[1.1rem] text-muted"> of 5</span>
        </Stat>
      </div>
      <p aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 font-mono text-[0.6rem] tracking-[0.07em] text-muted uppercase">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-1.5 bg-paper" />A day with a trade
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-1.5 bg-(--plate-blue)" />
          One of the five worst days
        </span>
      </p>
    </Plate>
  );
}

/** Two sample Trader Cards head to head: each score grows out from the middle, the higher one in blue. */
export function VersusPlate({ a, b }: { a: RecapSummary; b: RecapSummary }) {
  const vs = compareCards({ card: a.card ?? undefined }, { card: b.card ?? undefined });
  if (!vs) return null;
  const names = [a.archetype.name, b.archetype.name];
  return (
    <Plate label="A sample head to head" right={tallyText(vs)} describe={`A sample head to head: ${names[0]} against ${names[1]}, ${tallyText(vs)} on six scores.`}>
      <div aria-hidden className="grid grid-cols-2 gap-x-4 border-b border-line px-4 py-3">
        <p className="font-display text-[1.25rem] leading-[1.05] text-balance">{names[0]}</p>
        <p className="text-right font-display text-[1.25rem] leading-[1.05] text-balance">{names[1]}</p>
      </div>
      <div aria-hidden className="px-4 py-2">
        {vs.lines.map((line, i) => (
          <div key={line.id} className="grid h-[1.9rem] grid-cols-[1.7rem_minmax(0,1fr)_4.4rem_minmax(0,1fr)_1.7rem] items-center gap-x-1.5">
            <span className={`font-display text-[1.15rem] leading-none tabular-nums ${line.winner === "a" ? "text-(--plate-blue)" : ""}`}>{line.a}</span>
            <span className="flex h-2 justify-end border border-line bg-ink">
              <span
                className={`plate-fig-grow h-full origin-right ${line.winner === "a" ? "bg-(--plate-blue)" : "bg-paper"}`}
                style={{ width: `${line.a}%`, animationDelay: `${200 + i * 90}ms` }}
              />
            </span>
            <span className="text-center font-mono text-[0.58rem] leading-none tracking-[0.09em] uppercase">{line.name}</span>
            <span className="flex h-2 border border-line bg-ink">
              <span
                className={`plate-fig-grow h-full origin-left ${line.winner === "b" ? "bg-(--plate-blue)" : "bg-paper"}`}
                style={{ width: `${line.b}%`, animationDelay: `${200 + i * 90}ms` }}
              />
            </span>
            <span className={`text-right font-display text-[1.15rem] leading-none tabular-nums ${line.winner === "b" ? "text-(--plate-blue)" : ""}`}>{line.b}</span>
          </div>
        ))}
      </div>
    </Plate>
  );
}
