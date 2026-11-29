"use client";

import { formatCount, numberWord, periodLabel, plural } from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { usePhase } from "@/components/slides/time";
import { Aside, Body, CountUp, Fade, Foot, Frame, Hero, Lead, Row, Title, Val, cx, two } from "./primitives";
import { SlideCard } from "./TraderCard";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "10 am", "noon", "3 pm" for a New York hour. */
function hourLabel(hour: number): string {
  if (hour === 0) return "midnight";
  if (hour === 12) return "noon";
  return hour < 12 ? `${hour} am` : `${hour - 12} pm`;
}

function WeekBar({ trades, max, busiest, name, at }: { trades: number; max: number; busiest: boolean; name: string; at: number }) {
  const p = usePhase(at, 700);
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex h-[36cqw] items-end border-b border-paper">
        <div className={cx("w-full origin-bottom", busiest ? "bg-paper" : "border border-b-0 border-paper bg-panel")} style={{ height: `${Math.max(2, (trades / max) * 100)}%`, transform: `scaleY(${p})` }} />
      </div>
      <p className={cx("mt-[1.6cqw] font-mono text-[2.5cqw] leading-none tracking-[0.07em] uppercase", busiest ? "font-medium text-paper" : "text-muted")}>{name.slice(0, 3)}</p>
      <p className={cx("mt-[1.2cqw] font-display text-[5.6cqw] leading-none tabular-nums", !busiest && "text-muted")} style={{ opacity: p }}>
        {formatCount(trades)}
      </p>
    </div>
  );
}

/** The weekday they trade most, drawn as a week; and the hour, where the brokerage gives times. */
export function Clock({ summary, slideId }: SlideProps) {
  const c = summary.clock!;
  const max = Math.max(1, ...c.weekdays);
  const total = c.weekdays.reduce((sum, n) => sum + n, 0);
  const share = total > 0 ? Math.round(((c.weekdays[c.busiestWeekday] ?? 0) / total) * 100) : 0;
  const hours = c.hours;
  const hourMax = hours ? Math.max(1, ...hours) : 1;
  const strip = usePhase(1700, 800);
  return (
    <Frame label={`Your week · ${periodLabel(summary.coverage)}`} summary={summary} slideId={slideId}>
      <Lead>You trade most on</Lead>
      <Title at={200} className="mt-[1.4cqw] text-[14cqw] italic">
        {WEEKDAYS[c.busiestWeekday] ?? "Monday"}s.
      </Title>

      <div className="mt-[6cqw] flex gap-[2.4cqw]">
        {WEEKDAYS.map((name, i) => (
          <WeekBar key={name} name={name} trades={c.weekdays[i] ?? 0} max={max} busiest={i === c.busiestWeekday} at={600 + i * 140} />
        ))}
      </div>

      {hours && (
        <div className="mt-[5cqw]" style={{ opacity: strip }}>
          <div aria-hidden className="flex h-[8cqw] items-end gap-[0.4cqw] border-b border-paper">
            {hours.slice(0, 24).map((n, h) => (
              <span key={h} className={cx("flex-1", h === c.busiestHour ? "bg-paper" : "bg-paper/35")} style={{ height: `${n > 0 ? Math.max(6, (n / hourMax) * 100) : 0}%` }} />
            ))}
          </div>
          <p aria-hidden className="mt-[1.2cqw] flex justify-between font-mono text-[2.2cqw] leading-none tracking-[0.06em] text-muted uppercase">
            <span>Midnight</span>
            <span>Noon</span>
            <span>Midnight</span>
          </p>
        </div>
      )}

      <Foot>
        <Row first name={`${WEEKDAYS[c.busiestWeekday] ?? "Monday"}s`} at={1500}>
          <Aside>{share}% of your trades</Aside>
          <Val>{formatCount(c.weekdays[c.busiestWeekday] ?? 0)}</Val>
        </Row>
        {hours && c.busiestHour != null && (
          <Row name="Busiest hour" at={1900}>
            <Aside>New York time</Aside>
            <Val>{hourLabel(c.busiestHour)}</Val>
          </Row>
        )}
        <div className="mt-[3cqw]">
          <SlideCard summary={summary} slideId={slideId} />
        </div>
      </Foot>
    </Frame>
  );
}

function HalfRow({ name, first, second, at }: { name: string; first: number; second: number; at: number }) {
  const p = usePhase(at, 800);
  const max = Math.max(1, first, second);
  return (
    <div className="border-t border-line bg-ink py-[2.6cqw] first:border-paper">
      <p className="text-center font-mono text-[2.6cqw] leading-none tracking-[0.09em] text-muted uppercase">{name}</p>
      <div className="mt-[2cqw] flex items-center gap-[2cqw]">
        <p className={cx("w-[13cqw] font-display text-[8cqw] leading-none tabular-nums", first < second && "text-muted")}>{formatCount(first)}</p>
        <div aria-hidden className="flex h-[4.4cqw] flex-1 justify-end">
          <span className={cx("origin-right", first >= second ? "bg-paper" : "border border-paper bg-panel")} style={{ width: `${(first / max) * 100}%`, transform: `scaleX(${p})` }} />
        </div>
        <span aria-hidden className="h-[7cqw] w-px bg-paper" />
        <div aria-hidden className="flex h-[4.4cqw] flex-1">
          <span className={cx("origin-left", second >= first ? "bg-paper" : "border border-paper bg-panel")} style={{ width: `${(second / max) * 100}%`, transform: `scaleX(${p})` }} />
        </div>
        <p className={cx("w-[13cqw] text-right font-display text-[8cqw] leading-none tabular-nums", second < first && "text-muted")}>{formatCount(second)}</p>
      </div>
    </div>
  );
}

/** The first half of the year against the second. */
export function Halves({ summary, slideId }: SlideProps) {
  const h = summary.halves!;
  const change = h.first.trades > 0 ? (h.second.trades - h.first.trades) / h.first.trades : 0;
  return (
    <Frame label={`Two halves · ${periodLabel(summary.coverage)}`} summary={summary} slideId={slideId}>
      <Title at={0}>
        {change > 0.1 ? (
          <>
            You sped up <i>after June.</i>
          </>
        ) : change < -0.1 ? (
          <>
            You slowed down <i>after June.</i>
          </>
        ) : (
          <>
            Two halves, <i>about even.</i>
          </>
        )}
      </Title>

      <div className="mt-[6cqw]">
        <p className="mb-[2cqw] flex justify-between font-mono text-[2.7cqw] leading-none tracking-[0.09em] uppercase">
          <span>Jan to Jun</span>
          <span>Jul to Dec</span>
        </p>
        <HalfRow name="Trades" first={h.first.trades} second={h.second.trades} at={600} />
        <HalfRow name="Trade days" first={h.first.tradeDays} second={h.second.tradeDays} at={900} />
        <HalfRow name="Tickers" first={h.first.tickers} second={h.second.tickers} at={1200} />
      </div>

      <Foot>
        <Body at={1900} className="border-t border-paper bg-ink pt-[2.6cqw] font-display text-[6.6cqw] leading-[1.1]">
          {h.newInSecond > 0 ? (
            <>
              {capital(numberWord(h.newInSecond))} of those tickers were <i>new to you after June.</i>
            </>
          ) : (
            <>
              No new tickers after June. <i>You knew what you liked.</i>
            </>
          )}
        </Body>
        <div className="mt-[3cqw]">
          <SlideCard summary={summary} slideId={slideId} />
        </div>
      </Foot>
    </Frame>
  );
}

/** A seal for a prize: two rings and its number. */
function Seal({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 20 20" className="size-[15cqw] shrink-0" aria-hidden>
      <circle cx={10} cy={10} r={9.3} fill="none" stroke="currentColor" strokeWidth={0.5} />
      <circle cx={10} cy={10} r={7.2} fill="none" stroke="currentColor" strokeWidth={0.25} strokeDasharray="0.5 0.9" />
      <text x={10} y={12.7} textAnchor="middle" className="font-display" fontSize={8} fill="currentColor">
        {n}
      </text>
    </svg>
  );
}

/** One to three small prizes from the person's own year. */
export function Awards({ summary, slideId }: SlideProps) {
  const awards = (summary.awards ?? []).slice(0, 3);
  return (
    <Frame label={`Prizes · ${periodLabel(summary.coverage)}`} summary={summary} slideId={slideId}>
      <Title at={0}>
        {capital(numberWord(awards.length))} {plural(awards.length, "prize")}, <i>from your own year.</i>
      </Title>
      <Body at={500} className="mt-[2.6cqw] text-[3.8cqw] text-muted">
        Nobody else was in the running.
      </Body>

      <div className="my-auto flex flex-col gap-[3cqw] py-[5cqw]">
        {awards.map((a, i) => (
          <Fade key={a.id} at={800 + i * 700} className="flex items-center gap-[4cqw] border border-paper bg-panel p-[3.4cqw]">
            <Seal n={i + 1} />
            <div className="min-w-0">
              <p className="font-mono text-[2.5cqw] leading-none tracking-[0.09em] text-muted uppercase">Prize {two(i + 1)}</p>
              <p className="mt-[1.4cqw] font-display text-[8cqw] leading-[1] italic">{a.title}</p>
              <p className="mt-[1.4cqw] text-[3.8cqw] leading-[1.3]">{a.detail}</p>
            </div>
          </Fade>
        ))}
      </div>

      <Foot>
        <SlideCard summary={summary} slideId={slideId} />
      </Foot>
    </Frame>
  );
}

/** One playful number, with the facts it comes from. It is a joke and says so. */
export function TraderAge({ summary, slideId }: SlideProps) {
  const ta = summary.traderAge!;
  const at = Math.min(100, Math.max(0, ((ta.age - 18) / (80 - 18)) * 100));
  const p = usePhase(900, 900);
  return (
    <Frame label="Trader age · not your real one" summary={summary} slideId={slideId}>
      <Lead>You trade like someone aged</Lead>
      <Hero text={String(ta.age)} max={48} className="mt-[1.5cqw]">
        <CountUp value={ta.age} at={200} dur={1300} />
      </Hero>

      {/* A ruler from 18 to 80 with the number on it. */}
      <div aria-hidden className="relative mt-[7cqw] h-[10cqw]">
        <div className="absolute inset-x-0 top-[4cqw] h-px bg-paper" />
        {Array.from({ length: 32 }, (_, i) => (
          <span key={i} className="absolute top-[4cqw] w-px bg-paper/50" style={{ left: `${(i / 31) * 100}%`, height: i % 5 === 1 ? "2cqw" : "1.1cqw" }} />
        ))}
        <span className="absolute top-0 h-[4cqw] w-[1.2cqw] origin-bottom bg-paper" style={{ left: `${at}%`, transform: `translateX(-50%) scaleY(${p})` }} />
        <p className="absolute top-[7.4cqw] left-0 font-mono text-[2.3cqw] leading-none tracking-[0.06em] text-muted">18</p>
        <p className="absolute top-[7.4cqw] right-0 font-mono text-[2.3cqw] leading-none tracking-[0.06em] text-muted">80</p>
      </div>

      <Body at={1400} className="mt-[4cqw] text-[4.1cqw]">
        A joke number, not a fact about you. It comes from how you traded:
      </Body>

      <Foot>
        {ta.basis.slice(0, 3).map((reason, i) => (
          <Row key={reason} first={i === 0} at={1700 + i * 220} name={two(i + 1)}>
            <p className="font-display text-[6.2cqw] leading-[1.05]">{reason}</p>
          </Row>
        ))}
        <div className="mt-[3cqw]">
          <SlideCard summary={summary} slideId={slideId} />
        </div>
      </Foot>
    </Frame>
  );
}
