"use client";

import type { ListingMoment } from "@/lib/contracts";
import { MOMENTS } from "@/lib/moments";
import type { SlideProps } from "./types";
import { formatCount, momentText, plural, receipt, shortDate } from "./format";
import { Big, Body, Headline, Reveal, SlideFrame, Ticker } from "./primitives";
import { usePhase } from "./time";

const LISTING_MOMENT = { SPCX: "spcx-listing", ANT: "ant-listing" } as const;

/** SPCX and ANT: day-one trade, first action, still holds, quiz receipts. */
export function Listings({ summary, accent }: SlideProps) {
  const listings = summary.listings!;
  const dayOne = listings.some((l) => l.tradedOnListingDay);
  // "Never traded it" is a claim about absence, so it needs complete history that reaches back to the listing.
  const historyComplete = summary.status === "complete" && summary.notices.accountsWithoutHistory === 0;
  return (
    <SlideFrame accent={accent} eyebrow="New listings · 2026">
      <Headline at={0}>{dayOne ? "You were there on day one." : "The year's big listings."}</Headline>
      <div className="mt-[6cqw] flex flex-col gap-[5cqw]">
        {listings.map((l, i) => (
          <ListingCard
            key={l.symbol}
            listing={l}
            at={600 + i * 1100}
            canClaimNoTrades={historyComplete && summary.coverage.start <= MOMENTS[LISTING_MOMENT[l.symbol]].date}
          />
        ))}
      </div>
    </SlideFrame>
  );
}

function ListingCard({ listing: l, at, canClaimNoTrades }: { listing: ListingMoment; at: number; canClaimNoTrades: boolean }) {
  const moment = momentText(MOMENTS[LISTING_MOMENT[l.symbol]]);
  const quiz = l.quiz ? receipt(l.quiz, { action: l.tradedOnListingDay && l.firstAction ? l.firstAction : "nothing" }) : null;
  const stamp = usePhase(at + 900, 260);

  const lines: string[] = [];
  if (l.firstTradeDate && l.firstAction) {
    lines.push(l.tradedOnListingDay ? `Day one: you ${l.firstAction}.` : `First ${l.firstAction === "bought" ? "buy" : "sell"}: ${shortDate(l.firstTradeDate)}.`);
  }
  if (l.trades > 0) lines.push(`${formatCount(l.trades)} ${plural(l.trades, "trade")} in all.`);
  lines.push(l.holdsNow ? "Still holding." : l.trades > 0 ? "Not holding now." : "Not holding.");
  if (l.trades === 0 && l.holdsNow) lines.splice(0, lines.length, "You hold it.", ...(canClaimNoTrades ? ["Never traded it."] : []));

  return (
    <Reveal at={at} className="border border-line bg-panel/70 px-[4.4cqw] py-[4cqw]">
      <div className="flex items-baseline justify-between gap-[3cqw]">
        <Ticker symbol={l.symbol} className="text-[13cqw] leading-none text-(--accent)" />
        <span className="font-mono text-[3cqw] tracking-[0.1em] text-muted uppercase">Listed {moment.date}</span>
      </div>
      {l.tradedOnListingDay && (
        <span className="mt-[2.4cqw] inline-block bg-(--accent) px-[2cqw] py-[0.8cqw] font-mono text-[2.8cqw] font-bold tracking-[0.14em] text-ink uppercase">
          Day one
        </span>
      )}
      <p className="mt-[2.4cqw] text-[4.6cqw] leading-[1.35] text-paper/85">{lines.join(" ")}</p>
      {moment.fact && <p className="mt-[2cqw] font-mono text-[3cqw] leading-[1.4] text-muted">{moment.fact}</p>}
      {quiz && (
        <div className="mt-[3cqw] flex items-start justify-between gap-[3cqw] border-t border-dashed border-paper/25 pt-[2.6cqw]">
          <p className="text-[3.8cqw] leading-[1.3]">
            <span className="text-paper/65">{quiz.said}</span> <span className="font-bold">{quiz.did}</span>
          </p>
          <span
            className={`shrink-0 border-2 px-[1.6cqw] py-[0.5cqw] font-mono text-[2.5cqw] font-bold tracking-[0.1em] uppercase ${quiz.matches ? "border-(--accent) text-(--accent)" : "border-paper text-paper"}`}
            style={{ opacity: stamp, transform: `rotate(-6deg) scale(${1.5 - 0.5 * stamp})` }}
          >
            {quiz.matches ? "Checks out" : "Not quite"}
          </span>
        </div>
      )}
    </Reveal>
  );
}

/** Zero sells through the autumn window. Doing nothing is the result. */
export function HeldThrough({ summary, accent }: SlideProps) {
  const ht = summary.heldThrough!;
  const moment = momentText(MOMENTS["correction-window"]);
  const range = `${moment.date} – ${moment.endDate ?? ""}`;
  return (
    <SlideFrame accent={accent} eyebrow={moment.title ? `${range} · ${moment.title}` : range}>
      <Headline at={0}>
        From {moment.date} to {moment.endDate}, you sold
      </Headline>
      <Big text="0" max={62} className="mt-[1cqw]" />
      <Reveal at={600} className="font-display text-[13cqw] leading-none font-black tracking-[-0.04em]">
        things.
      </Reveal>
      <Body at={1200} className="mt-[5cqw] text-[5.4cqw]">
        {ht.positionsHeld === 1
          ? "You held your position through every one of those days."
          : `You held all ${formatCount(ht.positionsHeld)} positions through every one of those days.`}
      </Body>
      <Body at={1900} className="mt-[3cqw] text-[5.4cqw] text-paper">
        Doing nothing was the hard part. You did it.
      </Body>
      {moment.fact && (
        <Reveal at={2400} as="p" className="mt-[5cqw] font-mono text-[3.2cqw] leading-[1.4] text-muted">
          {moment.fact}
        </Reveal>
      )}
    </SlideFrame>
  );
}
