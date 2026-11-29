"use client";

import type { BigDaySection } from "@/lib/contracts";
import { MOMENTS } from "@/lib/moments";
import { bigDayVerb, fitSize, formatCount, formatMoney, momentText, monthName, numberWord, ordinal, periodLabel, plural, receipt, shortDate } from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { usePhase } from "@/components/slides/time";
import { Aside, Body, CountUp, Fact, Fade, Foot, Frame, Hero, Lead, Money, PrivateNote, QuizReceipt, Row, Ticker, TickerHero, Title, Unit, Val, cx } from "./primitives";

/**
 * LEGACY. The first build's slides that the new story never lists. They stay
 * drawn in the look only so a summary from before the new story (the demo
 * people, until the stats engine fills the new sections) still plays. Remove
 * with the LEGACY ids in the contract.
 */

const pad = (n: number) => String(n).padStart(2, "0");

function MonthStrip({ year, month, counts, start, end, busiest, peak, trades, at }: { year: number; month: number; counts: Map<string, number>; start: string; end: string; busiest: boolean; peak: string; trades: number; at: number }) {
  const p = usePhase(at, 350);
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return (
    <div className="flex h-[4.3cqw] items-center" style={{ opacity: p }}>
      <p className={cx("w-[9cqw] font-mono text-[2.5cqw] leading-none tracking-[0.07em] uppercase", busiest ? "font-medium text-paper" : "text-muted")}>{monthName(month, "short")}</p>
      <div className="flex h-[2.9cqw] flex-1 items-end gap-[0.35cqw]">
        {Array.from({ length: 31 }, (_, i) => {
          if (i >= days) return <span key={i} className="flex-1" />;
          const iso = `${year}-${pad(month + 1)}-${pad(i + 1)}`;
          const n = counts.get(iso) ?? 0;
          const covered = iso >= start && iso <= end;
          return <span key={i} className={cx("flex-1", n ? "bg-paper" : covered ? "bg-line" : "bg-transparent")} style={{ height: n ? (iso === peak ? "100%" : "62%") : "1px" }} />;
        })}
      </div>
      <p className={cx("w-[8cqw] text-right font-mono text-[2.7cqw] leading-none tabular-nums", busiest ? "font-medium text-paper" : "text-muted")}>{trades}</p>
    </div>
  );
}

/** A 12-month calendar of trade days, the busiest month and the busiest day. */
export function YearPicture({ summary }: SlideProps) {
  const yp = summary.yearPicture!;
  const counts = new Map(yp.days.map((d) => [d.date, d.trades]));
  return (
    <Frame label={`Trade days · ${periodLabel(summary.coverage)}`}>
      <Title at={0}>
        You traded on <CountUp value={yp.tradingDays} at={150} dur={1000} /> <i>{plural(yp.tradingDays, "day")}.</i>
      </Title>

      <div className="mt-[4cqw] border-y border-paper bg-ink py-[1.2cqw]">
        {Array.from({ length: 12 }, (_, m) => (
          <MonthStrip
            key={m}
            at={450 + m * 90}
            year={summary.year}
            month={m}
            counts={counts}
            start={summary.coverage.start}
            end={summary.coverage.end}
            busiest={m === yp.busiestMonth.month}
            peak={yp.busiestDay.date}
            trades={yp.monthlyTrades[m] ?? 0}
          />
        ))}
      </div>

      <Foot>
        <Row name="Busiest month" first at={2200}>
          <Aside>
            {formatCount(yp.busiestMonth.trades)} {plural(yp.busiestMonth.trades, "trade")}
          </Aside>
          <Val>{monthName(yp.busiestMonth.month)}</Val>
        </Row>
        <Row name="Busiest day" at={2450}>
          <Aside>
            {formatCount(yp.busiestDay.trades)} {plural(yp.busiestDay.trades, "trade")}
          </Aside>
          <Val>{shortDate(yp.busiestDay.date)}</Val>
        </Row>
      </Foot>
    </Frame>
  );
}

/** The top five, counted down: number five appears first, number one lands last. */
export function TopTickers({ summary }: SlideProps) {
  const top = summary.topTickers!.slice(0, 5);
  const n = top.length;
  return (
    <Frame label={`Top tickers · ${periodLabel(summary.coverage)}`}>
      <Title at={0}>Your top {numberWord(n)}</Title>
      <Foot>
        {top.map((t, i) => (
          <TopRow key={t.symbol} rank={i + 1} symbol={t.symbol} trades={t.trades} share={t.sharePct} at={700 + (n - 1 - i) * 450} />
        ))}
      </Foot>
    </Frame>
  );
}

function TopRow({ rank, symbol, trades, share, at }: { rank: number; symbol: string; trades: number; share: number; at: number }) {
  const p = usePhase(at, 450);
  const first = rank === 1;
  return (
    <div className={cx("flex items-baseline gap-[3cqw] border-t", first ? "border-paper pt-[2.4cqw] pb-[2.8cqw]" : "border-line py-[2.1cqw]")} style={{ opacity: p }}>
      <p className="w-[6cqw] font-mono text-[2.7cqw] leading-none tracking-[0.09em] text-muted">{pad(rank)}</p>
      <Ticker symbol={symbol} className={first ? "flex-1 text-[12.5cqw] leading-[0.86]" : "flex-1 text-[5.6cqw] leading-none"} />
      <Aside>
        {plural(trades, "trade")} · {share}%
      </Aside>
      <Val className={first ? "text-[9.4cqw]" : undefined}>{formatCount(trades)}</Val>
    </div>
  );
}

/** Most round trips in one ticker, and the fastest flip. */
export function CouldntQuit({ summary }: SlideProps) {
  const cq = summary.couldntQuit!;
  const flip = cq.fastestFlip;
  return (
    <Frame label={`Round trips · ${periodLabel(summary.coverage)}`}>
      <Lead>{cq.roundTrips >= 3 ? "You couldn't quit" : "In and out of"}</Lead>
      <TickerHero symbol={cq.symbol} />
      <Fade at={800} className="mt-[5cqw] flex items-baseline gap-[3cqw]">
        <p className="font-display text-[21cqw] leading-[0.8] tabular-nums">
          <CountUp value={cq.roundTrips} at={800} dur={900} />
        </p>
        <div>
          <p className="font-display text-[8.4cqw] leading-none italic">round {plural(cq.roundTrips, "trip")}.</p>
          <p className="mt-[1.2cqw] text-[3.7cqw] leading-[1.3] text-muted">Bought, sold, bought again.</p>
        </div>
      </Fade>

      {flip && (
        <Foot>
          <Row name="Fastest flip" first at={1900}>
            <p className="text-[3.9cqw] leading-[1.3]">
              <Ticker symbol={flip.symbol} />
              {flip.days === 0 ? ": bought and sold the same day." : `: in and out in ${numberWord(flip.days)} ${plural(flip.days, "day")}.`}
            </p>
          </Row>
        </Foot>
      )}
    </Frame>
  );
}

/** Ticker and date up front; the amount is a private figure. */
export function BiggestBuy({ summary }: SlideProps) {
  const bb = summary.biggestBuy!;
  const money = formatMoney(bb.amount, bb.currency);
  return (
    <Frame label={`Biggest buy · ${periodLabel(summary.coverage)}`}>
      <Lead>Your biggest single buy</Lead>
      <TickerHero symbol={bb.symbol} />
      <Fade at={700} as="p" className="mt-[2.4cqw] font-mono text-[4.2cqw] leading-none text-muted">
        {shortDate(bb.date)}
      </Fade>

      <Foot>
        <Fade at={1300} className="border-t border-paper bg-ink pt-[2.4cqw]">
          <p className="font-mono text-[2.7cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">Amount</p>
          <p className="mt-[1.6cqw] font-display leading-[0.9]" style={{ fontSize: `${fitSize(money.text, 17) * 0.94}cqw` }}>
            <Money amount={bb.amount} currency={bb.currency} at={1300} dur={1300} />
          </p>
        </Fade>
        <div className="mt-[3cqw]">
          <PrivateNote at={2300} />
        </div>
      </Foot>
    </Frame>
  );
}

const CADENCE = { weekly: "every week", biweekly: "every two weeks", monthly: "every month" } as const;

/** Recurring buys of one ticker. */
export function Autopilot({ summary }: SlideProps) {
  const ap = summary.autopilot!;
  return (
    <Frame label={`Autopilot · ${periodLabel(summary.coverage)}`}>
      <Lead>On autopilot:</Lead>
      <TickerHero symbol={ap.symbol} />
      <Body at={700} className="mt-[4.4cqw] text-[4.8cqw]">
        {formatCount(ap.buys)} {plural(ap.buys, "buy")}, {CADENCE[ap.cadence]}
        {ap.typicalDayOfMonth ? `, usually around the ${ordinal(ap.typicalDayOfMonth)}` : ""}.
      </Body>

      <Foot>
        <Body at={2600} className="border-t border-paper bg-ink pt-[2.6cqw] font-display text-[6.6cqw] leading-[1.1]">
          Set it and forget it. <i>The hardest strategy to stick to.</i>
        </Body>
      </Foot>
    </Frame>
  );
}

/** Payments, payers, "a payout every N days"; the total is private. */
export function Dividends({ summary }: SlideProps) {
  const d = summary.dividends!;
  return (
    <Frame label={`Dividends · ${periodLabel(summary.coverage)}`}>
      <Lead>You got paid</Lead>
      <Hero text={formatCount(d.payments)} className="mt-[1.5cqw]">
        <CountUp value={d.payments} at={200} dur={1000} />
      </Hero>
      <Unit>{d.payments === 1 ? "time." : "times."}</Unit>
      <Body at={1000} className="mt-[3.4cqw]">
        From {numberWord(d.payers)} {plural(d.payers, "payer")}
        {d.topPayer ? (
          <>
            , mostly <Ticker symbol={d.topPayer} />
          </>
        ) : null}
        .{d.reinvestments > 0 ? ` ${formatCount(d.reinvestments)} reinvested.` : ""}
        {d.everyNDays != null ? ` A payout every ${formatCount(d.everyNDays)} ${plural(d.everyNDays, "day")}.` : ""}
      </Body>

      <Foot>
        <Fade at={2000} className="border-t border-paper bg-ink pt-[2.4cqw]">
          <p className="font-mono text-[2.7cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">Total</p>
          <p className="mt-[1.4cqw] font-display text-[13cqw] leading-[0.9]">
            <Money amount={d.total} currency={d.currency} at={2000} dur={1200} />
          </p>
        </Fade>
        <div className="mt-[3cqw]">
          <PrivateNote at={2700} />
        </div>
      </Foot>
    </Frame>
  );
}

/** A floor, so the copy says "at least" (ADR 0003). */
export function Fees({ summary }: SlideProps) {
  const f = summary.fees!;
  const money = formatMoney(f.total, f.currency);
  return (
    <Frame label={`Fees · ${periodLabel(summary.coverage)}`}>
      <Lead>You paid at least</Lead>
      <p className="mt-[2cqw] font-display leading-[0.86] whitespace-nowrap" style={{ fontSize: `${Math.min(30, 80 / (Math.max(1, money.text.length + (money.code ? 2 : 0)) * 0.47))}cqw` }}>
        <Money amount={f.total} currency={f.currency} at={250} dur={1300} />
      </p>
      <Unit at={900}>in fees.</Unit>
      <Body at={1400} className="mt-[4cqw]">
        Across {formatCount(f.count)} {plural(f.count, "charge")}. Brokerages don&apos;t always report fees, so the real number could be higher.
      </Body>

      <Foot>
        <PrivateNote at={2100} />
      </Foot>
    </Frame>
  );
}

/**
 * Nov 5 and Nov 23: what the person did that day. Doing nothing is a result,
 * never a reason to skip. Market facts print only from verified rows.
 */
function BigDay({ day, which }: { day: BigDaySection; which: "nov5" | "nov23" }) {
  const moment = momentText(MOMENTS[which === "nov5" ? "nov5-selloff" : "nov23-rebound"]);
  const count = day.action === "bought" ? day.buys : day.action === "sold" ? day.sells : day.buys + day.sells;
  const nothing = day.action === "nothing";
  const quiz = day.quiz ? receipt(day.quiz, day) : null;

  return (
    <Frame label={moment.title ? `${moment.date} · ${moment.title}` : `${moment.date}, 2026`}>
      <Lead>On {moment.date}, you made</Lead>
      <div className="mt-[1.5cqw] flex items-end gap-[3.4cqw]">
        <Hero text={formatCount(count)}>{nothing ? "0" : <CountUp value={count} at={250} dur={1100} />}</Hero>
        <Unit at={700} className="mb-[-0.6cqw]">
          {nothing ? "trades." : `${bigDayVerb(day)}.`}
        </Unit>
      </div>

      {nothing ? (
        <Body at={1200} className="mt-[4cqw] max-w-[80cqw] text-[4.6cqw]">
          {which === "nov5" ? "No panic, no heroics. Doing nothing was the move." : "No chasing, no fear of missing out. Sitting still counts."}
        </Body>
      ) : (
        day.action === "both" && (
          <Body at={1100} className="mt-[3cqw]">
            {formatCount(day.buys)} {day.buys === 1 ? "buy" : "buys"}, {formatCount(day.sells)} {day.sells === 1 ? "sell" : "sells"}.
          </Body>
        )
      )}

      <Foot>
        {!nothing && day.tickers.length > 0 && (
          <Row name="Traded" first at={1300}>
            <p className="font-mono text-[4.2cqw] leading-none font-medium tracking-[0.04em]">{day.tickers.join("  ")}</p>
          </Row>
        )}
        {moment.fact && (
          <div className={cx("border-t bg-ink py-[2.1cqw]", !nothing && day.tickers.length > 0 ? "border-line" : "border-paper")}>
            <Fact at={1800}>{moment.fact}</Fact>
          </div>
        )}
        {quiz && <QuizReceipt {...quiz} at={2300} />}
      </Foot>
    </Frame>
  );
}

export function Nov5({ summary }: SlideProps) {
  return <BigDay day={summary.nov5!} which="nov5" />;
}

export function Nov23({ summary }: SlideProps) {
  return <BigDay day={summary.nov23!} which="nov23" />;
}

