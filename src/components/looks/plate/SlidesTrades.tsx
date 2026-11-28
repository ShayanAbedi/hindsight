"use client";

import { fitSize, formatCount, formatMoney, monthName, numberWord, ordinal, periodLabel, plural, shortDate } from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { usePhase } from "@/components/slides/time";
import { Aside, Body, CountUp, Fade, Foot, Frame, Hero, Lead, Money, PrivateNote, Row, Ticker, TickerHero, TilePlate, Title, Unit, Val, cx } from "./primitives";

const pad = (n: number) => String(n).padStart(2, "0");

/** Trades, buys, sells and tickers traded. */
export function TradeCount({ summary, piece, slideId }: SlideProps) {
  const tc = summary.tradeCount!;
  const buyPct = tc.trades > 0 ? Math.round((tc.buys / tc.trades) * 100) : 0;
  return (
    <Frame label={`Trades · ${periodLabel(summary.coverage)}`}>
      <Lead>You made</Lead>
      <Hero text={formatCount(tc.trades)} className="mt-[1.5cqw]">
        <CountUp value={tc.trades} at={200} dur={1500} />
      </Hero>
      <Unit at={900}>{plural(tc.trades, "trade")}.</Unit>

      <TilePlate piece={piece} slideId={slideId} height={32} at={1100} />

      <Foot>
        <Row name={plural(tc.buys, "Buy")} first at={1700}>
          <Aside>{buyPct}%</Aside>
          <Val>
            <CountUp value={tc.buys} at={1700} dur={900} />
          </Val>
        </Row>
        <Row name={plural(tc.sells, "Sell")} at={1900}>
          <Aside>{tc.trades > 0 ? 100 - buyPct : 0}%</Aside>
          <Val>
            <CountUp value={tc.sells} at={1900} dur={900} />
          </Val>
        </Row>
        <Row name={`${plural(tc.tickers, "Ticker")} traded`} at={2100}>
          <Val>
            <CountUp value={tc.tickers} at={2100} dur={900} />
          </Val>
        </Row>
        {tc.otherCurrencyTrades > 0 && (
          <Fade at={2600} as="p" className="border-t border-line bg-ink pt-[2cqw] text-[3.3cqw] leading-[1.35] text-muted">
            Includes {formatCount(tc.otherCurrencyTrades)} {plural(tc.otherCurrencyTrades, "trade")} in other currencies.
          </Fade>
        )}
      </Foot>
    </Frame>
  );
}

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
export function YearPicture({ summary, piece, slideId }: SlideProps) {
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

      <TilePlate piece={piece} slideId={slideId} height={20} at={1700} />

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
export function TopTickers({ summary, piece, slideId }: SlideProps) {
  const top = summary.topTickers!.slice(0, 5);
  const n = top.length;
  return (
    <Frame label={`Top tickers · ${periodLabel(summary.coverage)}`}>
      <Title at={0}>Your top {numberWord(n)}</Title>
      <TilePlate piece={piece} slideId={slideId} height={30} at={500} />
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
export function CouldntQuit({ summary, piece, slideId }: SlideProps) {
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

      <TilePlate piece={piece} slideId={slideId} height={30} at={1200} />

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
export function BiggestBuy({ summary, piece, slideId }: SlideProps) {
  const bb = summary.biggestBuy!;
  const money = formatMoney(bb.amount, bb.currency);
  return (
    <Frame label={`Biggest buy · ${periodLabel(summary.coverage)}`}>
      <Lead>Your biggest single buy</Lead>
      <TickerHero symbol={bb.symbol} />
      <Fade at={700} as="p" className="mt-[2.4cqw] font-mono text-[4.2cqw] leading-none text-muted">
        {shortDate(bb.date)}
      </Fade>

      <TilePlate piece={piece} slideId={slideId} height={30} at={900} />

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
export function Autopilot({ summary, piece, slideId }: SlideProps) {
  const ap = summary.autopilot!;
  return (
    <Frame label={`Autopilot · ${periodLabel(summary.coverage)}`}>
      <Lead>On autopilot:</Lead>
      <TickerHero symbol={ap.symbol} />
      <Body at={700} className="mt-[4.4cqw] text-[4.8cqw]">
        {formatCount(ap.buys)} {plural(ap.buys, "buy")}, {CADENCE[ap.cadence]}
        {ap.typicalDayOfMonth ? `, usually around the ${ordinal(ap.typicalDayOfMonth)}` : ""}.
      </Body>

      <TilePlate piece={piece} slideId={slideId} height={30} at={1200} />

      <Foot>
        <Body at={2600} className="border-t border-paper bg-ink pt-[2.6cqw] font-display text-[6.6cqw] leading-[1.1]">
          Set it and forget it. <i>The hardest strategy to stick to.</i>
        </Body>
      </Foot>
    </Frame>
  );
}

/** Calls against puts, selling to open, and same-week expiries. */
export function Options({ summary, piece, slideId }: SlideProps) {
  const o = summary.options!;
  return (
    <Frame label={`Options · ${periodLabel(summary.coverage)}`}>
      <Lead>You made</Lead>
      <Hero text={formatCount(o.trades)} className="mt-[1.5cqw]">
        <CountUp value={o.trades} at={200} dur={1100} />
      </Hero>
      <Unit className="text-[10cqw]">options {plural(o.trades, "trade")}.</Unit>

      <TilePlate piece={piece} slideId={slideId} height={22} at={1100} />

      <Foot>
        <Row name="Calls" first at={1500}>
          <Val>{o.callsPct}%</Val>
        </Row>
        <Row name="Puts" at={1700}>
          <Val>{o.putsPct}%</Val>
        </Row>
        <Row name="Sold to open" at={1900}>
          <Val>{o.soldToOpenPct}%</Val>
        </Row>
        {o.topUnderlying && (
          <Row name="Mostly on" at={2100}>
            <Ticker symbol={o.topUnderlying} className="text-[5.4cqw] leading-none" />
          </Row>
        )}
        {o.sameWeekExpiries > 0 && (
          <Body at={2400} className="border-t border-line bg-ink pt-[2.2cqw] text-[3.7cqw]">
            {formatCount(o.sameWeekExpiries)} {plural(o.sameWeekExpiries, "contract")} opened and expired in the same week.
          </Body>
        )}
      </Foot>
    </Frame>
  );
}

/** Payments, payers, "a payout every N days"; the total is private. */
export function Dividends({ summary, piece, slideId }: SlideProps) {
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

      <TilePlate piece={piece} slideId={slideId} height={22} at={1300} />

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
export function Fees({ summary, piece, slideId }: SlideProps) {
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

      <TilePlate piece={piece} slideId={slideId} height={28} at={1500} />

      <Foot>
        <PrivateNote at={2100} />
      </Foot>
    </Frame>
  );
}
