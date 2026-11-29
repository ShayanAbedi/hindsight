"use client";

import type { RecapSummary } from "@/lib/contracts";
import { formatCount, monthName, numberWord, periodLabel, plural, shortDate } from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { usePhase } from "@/components/slides/time";
import { useGuess } from "@/components/player/guess";
import { Aside, Body, CountUp, Fade, Foot, Frame, Hero, Lead, Row, Ticker, TickerHero, Title, Unit, Val, cx } from "./primitives";
import { SlideCard } from "./TraderCard";

const pad = (n: number) => String(n).padStart(2, "0");
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Days from Jan 1 of the date's year, read from the date-only string so no timezone can shift it. */
function dayOfYear(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86_400_000);
}

/** Weekdays from `start` to `end`, both included: the fallback for a summary without a market-day count. */
function weekdaysBetween(start: string, end: string): number {
  const [ys, ms, ds] = start.split("-").map(Number);
  const [ye, me, de] = end.split("-").map(Number);
  let count = 0;
  for (let t = Date.UTC(ys, ms - 1, ds); t <= Date.UTC(ye, me - 1, de); t += 86_400_000) {
    const day = new Date(t).getUTCDay();
    if (day !== 0 && day !== 6) count++;
  }
  return count;
}

/** "About one every 2 market days." */
function pace(summary: RecapSummary): string | null {
  const trades = summary.tradeCount?.trades ?? 0;
  const days = summary.tradeCount?.marketDays ?? weekdaysBetween(summary.coverage.start, summary.coverage.end);
  if (trades <= 0 || days <= 0) return null;
  const perDay = trades / days;
  if (perDay >= 1.5) return `About ${numberWord(Math.round(perDay))} every market day.`;
  const every = Math.round(days / trades);
  return every <= 1 ? "About one every market day." : `About one every ${numberWord(every)} market days.`;
}

function CalendarStrip({ year, month, counts, start, end, run, silence, at }: { year: number; month: number; counts: Map<string, number>; start: string; end: string; run: [string, string] | null; silence: [string, string] | null; at: number }) {
  const p = usePhase(at, 350);
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return (
    <div className="flex h-[3.1cqw] items-center" style={{ opacity: p }}>
      <p className="w-[8cqw] font-mono text-[2.2cqw] leading-none tracking-[0.07em] text-muted uppercase">{monthName(month, "short")}</p>
      <div className="flex h-[2.3cqw] flex-1 items-end">
        {Array.from({ length: 31 }, (_, i) => {
          if (i >= days) return <span key={i} className="flex-1" />;
          const iso = `${year}-${pad(month + 1)}-${pad(i + 1)}`;
          const n = counts.get(iso) ?? 0;
          const covered = iso >= start && iso <= end;
          const inRun = run != null && iso >= run[0] && iso <= run[1];
          const inSilence = silence != null && iso >= silence[0] && iso <= silence[1];
          if (n) return <span key={i} className="mx-[0.15cqw] flex-1 bg-paper" style={{ height: inRun ? "100%" : "60%" }} />;
          // The longest silence reads as one hollow bar; any other quiet day as a hairline.
          if (inSilence) return <span key={i} className="h-[70%] flex-1 border-y border-paper/60" />;
          return <span key={i} className={cx("mx-[0.15cqw] h-px flex-1", covered ? "bg-line" : "bg-transparent")} />;
        })}
      </div>
    </div>
  );
}

/** The real count against the guess, the pace, the calendar of trade days, the longest run and the longest silence. */
export function TradeCount({ summary, slideId }: SlideProps) {
  const tc = summary.tradeCount!;
  const yp = summary.yearPicture;
  const streaks = summary.streaks;
  const { choice } = useGuess();
  const guessed = summary.guess && choice !== null ? summary.guess.options[choice] : null;
  const right = summary.guess != null && choice === summary.guess.answerIndex;
  const rate = pace(summary);
  const counts = new Map((yp?.days ?? []).map((d) => [d.date, d.trades]));
  const run = streaks?.longestRun ?? null;
  const silence = streaks?.longestSilence ?? null;
  return (
    <Frame label={`Trades · ${periodLabel(summary.coverage)}`} summary={summary} slideId={slideId}>
      <Lead>You made</Lead>
      <div className="mt-[1.2cqw] flex items-end gap-[3cqw]">
        <Hero text={formatCount(tc.trades)} max={28}>
          <CountUp value={tc.trades} at={200} dur={1500} />
        </Hero>
        <Unit at={900} className="mb-[-0.4cqw] text-[10cqw]">
          {plural(tc.trades, "trade")}.
        </Unit>
      </div>
      {guessed !== null && (
        <Body at={1700} className="mt-[2.6cqw] text-[4cqw]">
          You guessed {formatCount(guessed)}. {right ? <b className="font-semibold">Spot on.</b> : <b className="font-semibold">{tc.trades > guessed ? "More than you thought." : "Fewer than you thought."}</b>}
        </Body>
      )}
      {rate && (
        <Fade at={1900} as="p" className="mt-[2.2cqw] font-display text-[6.2cqw] leading-[1.05] italic">
          {rate}
        </Fade>
      )}

      {yp && (
        <div className="mt-[2.6cqw] border-y border-paper bg-ink py-[0.9cqw]">
          {Array.from({ length: 12 }, (_, m) => (
            <CalendarStrip
              key={m}
              at={700 + m * 80}
              year={summary.year}
              month={m}
              counts={counts}
              start={summary.coverage.start}
              end={summary.coverage.end}
              run={run ? [run.start, run.end] : null}
              silence={silence ? [silence.start, silence.end] : null}
            />
          ))}
        </div>
      )}
      {(run || silence) && (
        <Fade at={2100} className="mt-[1.6cqw] flex flex-col gap-[0.7cqw] font-mono text-[2.5cqw] leading-[1.25] tracking-[0.05em] text-muted">
          {run && (
            <p className="flex items-center gap-[1.6cqw]">
              <span aria-hidden className="inline-block h-[2.2cqw] w-[1cqw] bg-paper" />
              <span>
                <span className="text-paper">Longest run: {formatCount(run.days)} market {plural(run.days, "day")}</span>, {shortDate(run.start)} to {shortDate(run.end)}
              </span>
            </p>
          )}
          {silence && (
            <p className="flex items-center gap-[1.6cqw]">
              <span aria-hidden className="inline-block h-[1.6cqw] w-[3cqw] border-y border-paper/60" />
              <span>
                <span className="text-paper">Longest silence: {formatCount(silence.days)} {plural(silence.days, "day")}</span>, {shortDate(silence.start)} to {shortDate(silence.end)}
              </span>
            </p>
          )}
        </Fade>
      )}
      {tc.otherCurrencyTrades > 0 && (
        <Fade at={2400} as="p" className="mt-[1.4cqw] text-[3.2cqw] leading-[1.35] text-muted">
          Includes {formatCount(tc.otherCurrencyTrades)} {plural(tc.otherCurrencyTrades, "trade")} in other currencies.
        </Fade>
      )}

      <Foot>
        <SlideCard summary={summary} slideId={slideId} at={2500} />
      </Foot>
    </Frame>
  );
}

/** Rank of each ticker at the end of each month: 0 is the lead, null before its first trade. */
function raceRanks(cumulative: number[][], tickers: number): (number | null)[][] {
  return cumulative.map((month) => {
    const order = Array.from({ length: tickers }, (_, i) => i)
      .filter((i) => (month[i] ?? 0) > 0)
      .sort((a, b) => (month[b] ?? 0) - (month[a] ?? 0) || a - b);
    return Array.from({ length: tickers }, (_, i) => (order.includes(i) ? order.indexOf(i) : null));
  });
}

/** The top five tickers changing places month by month until one wins. */
export function TickerRace({ summary, slideId }: SlideProps) {
  const race = summary.tickerRace!;
  const n = Math.min(race.symbols.length, 5);
  const months = race.cumulative.slice(0, 12);
  const ranks = raceRanks(months, n);
  const p = usePhase(700, 4200);
  const done = usePhase(4700, 500);
  const winner = race.symbols[0];
  // The first month from which the winner led without giving the lead back.
  let since = months.length - 1;
  while (since > 0 && ranks[since - 1]?.[0] === 0) since--;
  const ledAllYear = since === 0 || months.slice(0, since).every((m) => m.every((v) => v === 0));

  const W = 86;
  const left = 2;
  const right = 66;
  const top = 5;
  const lane = 8.4;
  const H = top + (n - 1) * lane + 9;
  const x = (m: number) => left + (m * (right - left)) / 11;
  const y = (rank: number) => top + rank * lane;
  const final = months[months.length - 1] ?? [];

  return (
    <Frame label={`Top tickers · ${periodLabel(summary.coverage)}`} summary={summary} slideId={slideId}>
      <Lead>Your top {numberWord(n)}, month by month</Lead>
      <Title at={200} className="mt-[2cqw] text-[9.6cqw]">
        <Ticker symbol={winner} className="tracking-[-0.02em]" /> {ledAllYear ? <i>led all year.</i> : <>took the lead <i>in {monthName(since)}.</i></>}
      </Title>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-[4cqw] block w-full" role="img" aria-label={`${winner} finished first of ${n}: ${race.symbols.slice(0, n).join(", ")}`}>
        <defs>
          <clipPath id="plate-race-clip">
            <rect x={0} y={0} width={left + (right - left) * p + 1.2} height={H} />
          </clipPath>
        </defs>
        {/* Month rules. */}
        {Array.from({ length: 12 }, (_, m) => (
          <g key={m}>
            <line x1={x(m)} y1={top - 3} x2={x(m)} y2={top + (n - 1) * lane + 3} stroke="currentColor" strokeOpacity={0.1} strokeWidth={0.2} />
            <text x={x(m)} y={H - 1} textAnchor="middle" className="font-mono" fontSize={2.1} fill="currentColor" fillOpacity={0.55}>
              {monthName(m, "short").charAt(0)}
            </text>
          </g>
        ))}
        <g clipPath="url(#plate-race-clip)">
          {Array.from({ length: n }, (_, i) => n - 1 - i).map((t) => {
            const points = ranks.map((month, m) => (month[t] == null ? null : `${x(m)},${y(month[t]!)}`)).filter(Boolean) as string[];
            if (points.length === 0) return null;
            const [sx, sy] = points[0].split(",").map(Number);
            return (
              <g key={race.symbols[t]}>
                <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeOpacity={t === 0 ? 1 : 0.42} strokeWidth={t === 0 ? 1.1 : 0.5} strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={sx} cy={sy} r={t === 0 ? 1.1 : 0.8} fill="currentColor" fillOpacity={t === 0 ? 1 : 0.6} />
              </g>
            );
          })}
        </g>
        {/* The finish: each ticker at its final place, with its trades. */}
        <g opacity={done}>
          {Array.from({ length: n }, (_, t) => (
            <g key={race.symbols[t]}>
              <text x={right + 3} y={y(t) + 1.1} className="font-mono" fontSize={t === 0 ? 4 : 3.2} fontWeight={500} fill="currentColor" fillOpacity={t === 0 ? 1 : 0.75}>
                {race.symbols[t]}
              </text>
              <text x={W} y={y(t) + 1.1} textAnchor="end" className="font-mono" fontSize={2.6} fill="currentColor" fillOpacity={0.6}>
                {formatCount(final[t] ?? 0)}
              </text>
            </g>
          ))}
        </g>
      </svg>

      <Foot>
        <SlideCard summary={summary} slideId={slideId} at={4600} />
      </Foot>
    </Frame>
  );
}

/** One ticker's year: first and last trade, buys and sells, round trips, longest gap. */
export function TopTicker({ summary, slideId }: SlideProps) {
  const tt = summary.topTicker!;
  const total = dayOfYear(`${summary.year}-12-31`);
  const from = (dayOfYear(tt.firstTrade) / total) * 100;
  const to = (dayOfYear(tt.lastTrade) / total) * 100;
  const span = usePhase(900, 1200);
  return (
    <Frame label={`Most traded · ${periodLabel(summary.coverage)}`} summary={summary} slideId={slideId}>
      <Lead>The one you kept coming back to</Lead>
      <TickerHero symbol={tt.symbol} max={26} />

      {/* The year as a line, and the stretch between the first and last trade of it. */}
      <div aria-hidden className="relative mt-[6.4cqw] h-[9cqw]">
        <div className="absolute inset-x-0 top-[3cqw] h-px bg-paper/30" />
        {Array.from({ length: 13 }, (_, m) => (
          <span key={m} className="absolute top-[2.2cqw] h-[1.7cqw] w-px bg-paper/30" style={{ left: `${(m / 12) * 100}%` }} />
        ))}
        <div className="absolute top-[2.55cqw] h-[1cqw] bg-paper" style={{ left: `${from}%`, width: `${Math.max(0.8, (to - from) * span)}%` }} />
        <p className="absolute top-[5.4cqw] font-mono text-[2.4cqw] leading-none tracking-[0.06em] whitespace-nowrap uppercase" style={{ left: `${Math.min(from, 70)}%` }}>
          {shortDate(tt.firstTrade)}
        </p>
        <p className="absolute top-[5.4cqw] -translate-x-full font-mono text-[2.4cqw] leading-none tracking-[0.06em] whitespace-nowrap uppercase" style={{ left: `${Math.max(to, 30)}%`, opacity: span }}>
          {shortDate(tt.lastTrade)}
        </p>
      </div>

      <div className="mt-[3cqw]">
        <Row dense first name="Trades" at={1300}>
          <Aside>{tt.sharePct}% of all</Aside>
          <Val dense>
            <CountUp value={tt.trades} at={1300} dur={900} />
          </Val>
        </Row>
        <Row dense name="Buys / sells" at={1500}>
          <Val dense>
            {formatCount(tt.buys)} / {formatCount(tt.sells)}
          </Val>
        </Row>
        <Row dense name="Round trips" at={1700}>
          <Val dense>{formatCount(tt.roundTrips)}</Val>
        </Row>
        {tt.longestGapDays != null && (
          <Row dense name="Longest gap" at={1900}>
            <Val dense>
              {formatCount(tt.longestGapDays)} {plural(tt.longestGapDays, "day")}
            </Val>
          </Row>
        )}
      </div>

      <Foot>
        <SlideCard summary={summary} slideId={slideId} at={2400} />
      </Foot>
    </Frame>
  );
}

/** Where a number of days sits on a ruler from one day to a year, which grows by ratio so short and long holds both show. */
const onRuler = (days: number) => (Math.log(Math.min(366, Math.max(1, days + 1))) / Math.log(366)) * 100;

/** Typical hold, fastest exit, longest hold, and the share of buys still held. */
export function HoldingTime({ summary, slideId }: SlideProps) {
  const ht = summary.holdingTime!;
  // "You never sold" is a claim about absence, so it needs complete history.
  const historyComplete = summary.status === "complete" && summary.notices.accountsWithoutHistory === 0;
  const marks = usePhase(1000, 900);
  const typical = ht.typicalHoldDays;
  const stops = [
    { label: "1 day", days: 1 },
    { label: "1 week", days: 7 },
    { label: "1 month", days: 30 },
    { label: "3 months", days: 91 },
    { label: "1 year", days: 365 },
  ];
  return (
    <Frame label={`Holding time · ${periodLabel(summary.coverage)}`} summary={summary} slideId={slideId}>
      {typical != null ? (
        <>
          <Lead>You typically held for</Lead>
          <div className="mt-[1.2cqw] flex items-end gap-[3cqw]">
            <Hero text={formatCount(typical)} max={28}>
              <CountUp value={typical} at={200} dur={1000} />
            </Hero>
            <Unit className="mb-[-0.4cqw] text-[10cqw]">{plural(typical, "day")}.</Unit>
          </div>
          <Body at={900} className="mt-[2.4cqw] text-[3.8cqw] text-muted">
            The middle of {formatCount(ht.closedRoundTrips)} {plural(ht.closedRoundTrips, "buy")} you later sold.
          </Body>
        </>
      ) : (
        <Title at={100}>{historyComplete ? <>You sold nothing <i>you bought this year.</i></> : <>No buy of this year <i>has been sold yet,</i> in the trades we can see.</>}</Title>
      )}

      {/* A ruler from a day to a year, with the fastest exit, the typical hold and the longest hold on it. */}
      <div aria-hidden className="relative mt-[7cqw] h-[12cqw]">
        <div className="absolute inset-x-0 top-[5cqw] h-px bg-paper" />
        {stops.map((s) => (
          <div key={s.label} className="absolute top-[5cqw]" style={{ left: `${onRuler(s.days - 1)}%` }}>
            <span className="absolute left-0 h-[1.6cqw] w-px bg-paper" />
            <span className={cx("absolute top-[2.6cqw] font-mono text-[2.1cqw] leading-none tracking-[0.05em] whitespace-nowrap text-muted uppercase", s.days === 1 ? "left-0" : s.days === 365 ? "right-0" : "-translate-x-1/2")}>{s.label}</span>
          </div>
        ))}
        {ht.fastestExit && <span className="absolute top-[2.6cqw] h-[2.4cqw] w-[0.5cqw] bg-paper/60" style={{ left: `${onRuler(ht.fastestExit.days)}%`, opacity: marks }} />}
        {ht.longestHold && <span className="absolute top-[2.6cqw] h-[2.4cqw] w-[0.5cqw] bg-paper/60" style={{ left: `${onRuler(ht.longestHold.days)}%`, opacity: marks }} />}
        {typical != null && <span className="absolute top-0 h-[5cqw] w-[1.1cqw] -translate-x-1/2 bg-paper" style={{ left: `${onRuler(typical)}%`, transform: `translateX(-50%) scaleY(${marks})`, transformOrigin: "bottom" }} />}
      </div>

      <div className="mt-[3.4cqw]">
        {ht.fastestExit && (
          <Row dense first name="Fastest exit" at={1500}>
            <Aside>
              <Ticker symbol={ht.fastestExit.symbol} />
            </Aside>
            <Val dense>{ht.fastestExit.days === 0 ? "same day" : `${formatCount(ht.fastestExit.days)} ${plural(ht.fastestExit.days, "day")}`}</Val>
          </Row>
        )}
        {ht.longestHold && (
          <Row dense first={!ht.fastestExit} name="Longest hold" at={1700}>
            <Aside>
              <Ticker symbol={ht.longestHold.symbol} />
            </Aside>
            <Val dense>
              {formatCount(ht.longestHold.days)} {plural(ht.longestHold.days, "day")}
            </Val>
          </Row>
        )}
        <Row dense first={!ht.fastestExit && !ht.longestHold} name="Still holding" at={1900}>
          <Aside>of this year&apos;s buys</Aside>
          <Val dense>{ht.stillHeldPct}%</Val>
        </Row>
      </div>

      <Foot>
        <SlideCard summary={summary} slideId={slideId} at={2400} />
      </Foot>
    </Frame>
  );
}

/** Calls against puts, selling to open, and same-week expiries. */
export function Options({ summary, slideId }: SlideProps) {
  const o = summary.options!;
  const split = usePhase(1100, 900);
  return (
    <Frame label={`Options · ${periodLabel(summary.coverage)}`} summary={summary} slideId={slideId}>
      <Lead>You made</Lead>
      <Hero text={formatCount(o.trades)} className="mt-[1.5cqw]">
        <CountUp value={o.trades} at={200} dur={1100} />
      </Hero>
      <Unit className="text-[10cqw]">options {plural(o.trades, "trade")}.</Unit>

      {/* Calls solid, puts in outline, each as wide as its share. */}
      <div className="mt-[7cqw]">
        <div aria-hidden className="flex h-[9cqw] gap-[0.6cqw]">
          <span className="bg-paper" style={{ width: `${o.callsPct * split}%` }} />
          <span className="border border-paper bg-panel" style={{ width: `${o.putsPct * split}%` }} />
        </div>
        <Fade at={1500} className="mt-[1.8cqw] flex justify-between font-mono text-[3cqw] leading-none tracking-[0.06em] uppercase">
          <span>{o.callsPct}% calls</span>
          <span className="text-muted">{o.putsPct}% puts</span>
        </Fade>
      </div>

      <Foot>
        <Row name="Sold to open" first at={1900}>
          <Val>{o.soldToOpenPct}%</Val>
        </Row>
        {o.topUnderlying && (
          <Row name="Mostly on" at={2100}>
            <Ticker symbol={o.topUnderlying} className="text-[5.4cqw] leading-none" />
          </Row>
        )}
        {o.sameWeekExpiries > 0 && (
          <Body at={2400} className="border-t border-line bg-ink pt-[2.2cqw] text-[3.9cqw]">
            {capital(numberWord(o.sameWeekExpiries))} {plural(o.sameWeekExpiries, "contract")} opened and expired in the same week.
          </Body>
        )}
        <div className="mt-[3cqw]">
          <SlideCard summary={summary} slideId={slideId} />
        </div>
      </Foot>
    </Frame>
  );
}
