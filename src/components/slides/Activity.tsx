"use client";

import type { SlideProps } from "./types";
import { fitSize, formatCount, formatMoney, numberWord, ordinal, periodLabel, plural, shortDate } from "./format";
import { Big, Body, CountUp, Headline, Money, PrivateNote, Reveal, SlideFrame, Stat, Ticker } from "./primitives";
import { usePhase } from "./time";

/** Most round trips in one ticker, and the fastest flip. */
export function CouldntQuit({ summary, accent }: SlideProps) {
  const cq = summary.couldntQuit!;
  const flip = cq.fastestFlip;
  return (
    <SlideFrame accent={accent} eyebrow={`Round trips · ${periodLabel(summary.coverage)}`}>
      <Headline at={0}>{cq.roundTrips >= 3 ? "You couldn't quit" : "In and out of"}</Headline>
      <Big text={cq.symbol} mono max={36} className="mt-[3cqw]" />
      <Reveal at={800} className="mt-[6cqw] flex items-baseline gap-[3cqw]">
        <span className="font-display text-[22cqw] leading-none font-black tracking-[-0.04em] tabular-nums">
          <CountUp value={cq.roundTrips} at={800} dur={900} />
        </span>
        <span className="font-display text-[7cqw] leading-[1.05] font-extrabold">
          round {plural(cq.roundTrips, "trip")}.
          <span className="block text-[4.4cqw] font-semibold text-paper/65">Bought, sold, bought again.</span>
        </span>
      </Reveal>
      {flip && (
        <Reveal at={1900} className="mt-[8cqw] border-l-[1.2cqw] border-(--accent) pl-[4cqw]">
          <p className="font-mono text-[2.9cqw] tracking-[0.12em] text-muted uppercase">Fastest flip</p>
          <p className="mt-[1.4cqw] text-[5.4cqw] leading-[1.25]">
            <Ticker symbol={flip.symbol} className="text-(--accent)" />
            {flip.days === 0 ? ": bought and sold the same day." : `: in and out in ${numberWord(flip.days)} ${plural(flip.days, "day")}.`}
          </p>
        </Reveal>
      )}
    </SlideFrame>
  );
}

/** Ticker and date up front; the amount is a private figure. */
export function BiggestBuy({ summary, accent }: SlideProps) {
  const bb = summary.biggestBuy!;
  const money = formatMoney(bb.amount, bb.currency);
  return (
    <SlideFrame accent={accent} eyebrow={`Biggest buy · ${periodLabel(summary.coverage)}`}>
      <Headline at={0}>Your biggest single buy</Headline>
      <Big text={bb.symbol} mono max={38} className="mt-[4cqw]" />
      <Reveal at={700} as="p" className="mt-[3cqw] font-mono text-[5cqw] text-paper/70">
        {shortDate(bb.date)}
      </Reveal>
      <Reveal at={1300} className="mt-[9cqw]">
        <p className="font-display leading-none font-black tracking-[-0.04em]" style={{ fontSize: `${fitSize(money.text, 17)}cqw` }}>
          <Money amount={bb.amount} currency={bb.currency} at={1300} dur={1300} />
        </p>
      </Reveal>
      <div className="mt-[5cqw]">
        <PrivateNote at={2300} />
      </div>
    </SlideFrame>
  );
}

const CADENCE = { weekly: "every week", biweekly: "every two weeks", monthly: "every month" } as const;

/** Recurring buys of one ticker, drawn as a steady row of ticks. */
export function Autopilot({ summary, accent }: SlideProps) {
  const ap = summary.autopilot!;
  const ticks = Math.min(ap.buys, 52);
  return (
    <SlideFrame accent={accent} eyebrow={`Autopilot · ${periodLabel(summary.coverage)}`}>
      <Headline at={0}>On autopilot:</Headline>
      <Big text={ap.symbol} mono max={38} className="mt-[3cqw]" />
      <Body at={700} className="mt-[5cqw] text-[5.6cqw]">
        {formatCount(ap.buys)} {plural(ap.buys, "buy")}, {CADENCE[ap.cadence]}
        {ap.typicalDayOfMonth ? `, usually around the ${ordinal(ap.typicalDayOfMonth)}` : ""}.
      </Body>
      <div aria-hidden className="mt-[8cqw] flex flex-wrap gap-[1.2cqw]">
        {Array.from({ length: ticks }, (_, i) => (
          <Tick key={i} at={1200 + i * Math.min(90, 2600 / ticks)} />
        ))}
      </div>
      <Body at={1200 + 2700} className="mt-[7cqw]">
        Set it and forget it. The hardest strategy to stick to.
      </Body>
    </SlideFrame>
  );
}

function Tick({ at }: { at: number }) {
  const p = usePhase(at, 200);
  return <span className="h-[7cqw] w-[2.2cqw] origin-bottom bg-(--accent)" style={{ transform: `scaleY(${p})`, opacity: 0.35 + 0.65 * p }} />;
}

/** Calls vs puts, selling to open, same-week expiries. */
export function Options({ summary, accent }: SlideProps) {
  const o = summary.options!;
  const split = usePhase(1300, 900);
  return (
    <SlideFrame accent={accent} eyebrow={`Options · ${periodLabel(summary.coverage)}`}>
      <Headline at={0}>You made</Headline>
      <Big text={formatCount(o.trades)} max={44} className="mt-[1cqw]">
        <CountUp value={o.trades} at={200} dur={1100} />
      </Big>
      <Reveal at={700} className="font-display text-[11cqw] leading-none font-black tracking-[-0.04em]">
        options {plural(o.trades, "trade")}.
      </Reveal>

      <Reveal at={1200} className="mt-[8cqw]">
        <div className="flex h-[9cqw] w-full gap-[0.6cqw] overflow-hidden">
          <div className="flex h-full items-center bg-(--accent) px-[2cqw]" style={{ width: `${o.callsPct * split}%` }} />
          <div className="flex h-full items-center bg-paper/45" style={{ width: `${o.putsPct * split}%` }} />
        </div>
        <div className="mt-[1.8cqw] flex justify-between font-mono text-[3.8cqw]">
          <span className="text-(--accent)">{o.callsPct}% calls</span>
          <span className="text-paper/70">{o.putsPct}% puts</span>
        </div>
      </Reveal>

      <div className="mt-[7cqw] grid grid-cols-2 gap-[3cqw]">
        <Stat label="Sold to open" at={2000}>
          {o.soldToOpenPct}%
        </Stat>
        {o.topUnderlying && (
          <Stat label="Mostly on" at={2400} accent>
            <Ticker symbol={o.topUnderlying} />
          </Stat>
        )}
      </div>
      {o.sameWeekExpiries > 0 && (
        <Body at={2500} className="mt-[6cqw] text-[4.6cqw]">
          {formatCount(o.sameWeekExpiries)} {plural(o.sameWeekExpiries, "contract")} opened and expired in the same week.
        </Body>
      )}
    </SlideFrame>
  );
}

/** Payments, payers, "a payout every N days"; the total is private. */
export function Dividends({ summary, accent }: SlideProps) {
  const d = summary.dividends!;
  return (
    <SlideFrame accent={accent} eyebrow={`Dividends · ${periodLabel(summary.coverage)}`}>
      <Headline at={0}>You got paid</Headline>
      <Big text={formatCount(d.payments)} max={44} className="mt-[1cqw]">
        <CountUp value={d.payments} at={200} dur={1000} />
      </Big>
      <Reveal at={700} className="font-display text-[11cqw] leading-none font-black tracking-[-0.04em]">
        {d.payments === 1 ? "time." : "times."}
      </Reveal>
      <Body at={1100} className="mt-[4cqw]">
        From {numberWord(d.payers)} {plural(d.payers, "payer")}
        {d.topPayer ? (
          <>
            , mostly <Ticker symbol={d.topPayer} className="text-(--accent)" />
          </>
        ) : null}
        .{d.reinvestments > 0 ? ` ${formatCount(d.reinvestments)} reinvested.` : ""}
      </Body>
      {d.everyNDays != null && (
        <Reveal at={1600} as="p" className="mt-[6cqw] font-display text-[8cqw] leading-[1.05] font-extrabold tracking-[-0.02em]">
          A payout every <span className="text-(--accent)">{formatCount(d.everyNDays)}</span> {plural(d.everyNDays, "day")}.
        </Reveal>
      )}
      <Reveal at={2200} className="mt-[7cqw] border-t border-line pt-[4cqw]">
        <p className="font-mono text-[2.9cqw] tracking-[0.12em] text-muted uppercase">Total</p>
        <p className="mt-[1cqw] font-display text-[12cqw] leading-none font-black tracking-[-0.04em]">
          <Money amount={d.total} currency={d.currency} at={2200} dur={1200} />
        </p>
      </Reveal>
      <div className="mt-[4cqw]">
        <PrivateNote at={2800} />
      </div>
    </SlideFrame>
  );
}

/** A floor, so the copy says "at least" (ADR 0003). */
export function Fees({ summary, accent }: SlideProps) {
  const f = summary.fees!;
  const money = formatMoney(f.total, f.currency);
  return (
    <SlideFrame accent={accent} eyebrow={`Fees · ${periodLabel(summary.coverage)}`}>
      <Headline at={0}>You paid at least</Headline>
      <Big text={`${money.text}${money.code ? " ·" : ""}`} max={30} className="mt-[3cqw]">
        <Money amount={f.total} currency={f.currency} at={250} dur={1300} />
      </Big>
      <Reveal at={900} className="mt-[3cqw] font-display text-[9cqw] leading-none font-black tracking-[-0.03em]">
        in fees.
      </Reveal>
      <Body at={1400} className="mt-[6cqw]">
        Across {formatCount(f.count)} {plural(f.count, "charge")}. Brokerages don&apos;t always report fees, so the real number could be higher.
      </Body>
      <div className="mt-[6cqw]">
        <PrivateNote at={2100} />
      </div>
    </SlideFrame>
  );
}
