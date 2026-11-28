"use client";

import type { BigDaySection, ListingMoment } from "@/lib/contracts";
import { MOMENTS } from "@/lib/moments";
import { bigDayVerb, formatCount, momentText, plural, receipt, shortDate } from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { usePhase } from "@/components/slides/time";
import { Body, CountUp, Fact, Fade, Foot, Frame, Hero, Lead, QuizReceipt, Row, Ticker, TilePlate, Title, Unit, cx } from "./primitives";

/**
 * Nov 5 and Nov 23: what the person did that day. Doing nothing is a result,
 * never a reason to skip. Market facts print only from verified rows.
 */
function BigDay({ day, which, piece, slideId }: { day: BigDaySection; which: "nov5" | "nov23" } & Pick<SlideProps, "piece" | "slideId">) {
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

      <TilePlate piece={piece} slideId={slideId} height={quiz ? 24 : 32} at={1000} />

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

export function Nov5({ summary, piece, slideId }: SlideProps) {
  return <BigDay day={summary.nov5!} which="nov5" piece={piece} slideId={slideId} />;
}

export function Nov23({ summary, piece, slideId }: SlideProps) {
  return <BigDay day={summary.nov23!} which="nov23" piece={piece} slideId={slideId} />;
}

const LISTING_MOMENT = { SPCX: "spcx-listing", ANT: "ant-listing" } as const;

/** SPCX and ANT: day-one trade, first action, still holds, quiz receipts. */
export function Listings({ summary, piece, slideId }: SlideProps) {
  const listings = summary.listings!;
  const dayOne = listings.some((l) => l.tradedOnListingDay);
  // "Never traded it" is a claim about absence, so it needs complete history that reaches back to the listing.
  const historyComplete = summary.status === "complete" && summary.notices.accountsWithoutHistory === 0;
  return (
    <Frame label="New listings · 2026">
      <Title at={0} className="text-[9.4cqw]">
        {dayOne ? (
          <>
            You were there <i>on day one.</i>
          </>
        ) : (
          "The year's big listings."
        )}
      </Title>
      <TilePlate piece={piece} slideId={slideId} height={listings.length > 1 ? 18 : 30} at={500} />
      <Foot>
        {listings.map((l, i) => (
          <ListingEntry
            key={l.symbol}
            listing={l}
            first={i === 0}
            at={700 + i * 1000}
            canClaimNoTrades={historyComplete && summary.coverage.start <= MOMENTS[LISTING_MOMENT[l.symbol]].date}
          />
        ))}
      </Foot>
    </Frame>
  );
}

function ListingEntry({ listing: l, at, canClaimNoTrades, first }: { listing: ListingMoment; at: number; canClaimNoTrades: boolean; first: boolean }) {
  const moment = momentText(MOMENTS[LISTING_MOMENT[l.symbol]]);
  const quiz = l.quiz ? receipt(l.quiz, { action: l.tradedOnListingDay && l.firstAction ? l.firstAction : "nothing" }) : null;
  const stamp = usePhase(at + 800, 300);

  const lines: string[] = [];
  if (l.firstTradeDate && l.firstAction) {
    lines.push(l.tradedOnListingDay ? `Day one: you ${l.firstAction}.` : `First ${l.firstAction === "bought" ? "buy" : "sell"}: ${shortDate(l.firstTradeDate)}.`);
  }
  if (l.trades > 0) lines.push(`${formatCount(l.trades)} ${plural(l.trades, "trade")} in all.`);
  lines.push(l.holdsNow ? "Still holding." : l.trades > 0 ? "Not holding now." : "Not holding.");
  if (l.trades === 0 && l.holdsNow) lines.splice(0, lines.length, "You hold it.", ...(canClaimNoTrades ? ["Never traded it."] : []));

  return (
    <Fade at={at} className={cx("border-t bg-ink pt-[2.2cqw] pb-[2.6cqw]", first ? "border-paper" : "border-line")}>
      <div className="flex items-baseline justify-between gap-[3cqw]">
        <Ticker symbol={l.symbol} className="text-[8.6cqw] leading-none" />
        <p className="flex items-center gap-[2cqw] font-mono text-[2.5cqw] leading-none tracking-[0.09em] text-muted uppercase">
          Listed {moment.date}
          {l.tradedOnListingDay && <span className="bg-paper px-[1.4cqw] py-[0.7cqw] font-medium text-ink">Day one</span>}
        </p>
      </div>
      <p className="mt-[1.8cqw] text-[3.9cqw] leading-[1.35]">{lines.join(" ")}</p>
      {moment.fact && <p className="mt-[1.2cqw] font-mono text-[2.6cqw] leading-[1.4] text-muted">{moment.fact}</p>}
      {quiz && (
        <div className="mt-[1.8cqw] flex items-center justify-between gap-[3cqw]">
          <p className="text-[3.5cqw] leading-[1.3]">
            <span className="text-muted">{quiz.said}</span> <span className="font-semibold">{quiz.did}</span>
          </p>
          <p className={cx("shrink-0 border border-paper px-[1.4cqw] py-[0.6cqw] font-mono text-[2.3cqw] leading-none font-medium tracking-[0.09em] uppercase", quiz.matches ? "bg-paper text-ink" : "text-paper")} style={{ opacity: stamp }}>
            {quiz.matches ? "Checks out" : "Not quite"}
          </p>
        </div>
      )}
    </Fade>
  );
}

/** Zero sells through the autumn window. Doing nothing is the result. */
export function HeldThrough({ summary, piece, slideId }: SlideProps) {
  const ht = summary.heldThrough!;
  const moment = momentText(MOMENTS["correction-window"]);
  const range = `${moment.date} – ${moment.endDate ?? ""}`;
  return (
    <Frame label={moment.title ? `${range} · ${moment.title}` : range}>
      <Lead>
        From {moment.date} to {moment.endDate}, you sold
      </Lead>
      <div className="mt-[1.5cqw] flex items-end gap-[3.4cqw]">
        <Hero text="0" max={44} />
        <Unit at={600} className="mb-[-0.6cqw]">
          things.
        </Unit>
      </div>
      <Body at={1200} className="mt-[4.4cqw] text-[4.6cqw]">
        {ht.positionsHeld === 1 ? "You held your position through every one of those days." : `You held all ${formatCount(ht.positionsHeld)} positions through every one of those days.`}
      </Body>

      <TilePlate piece={piece} slideId={slideId} height={22} at={1300} />

      <Foot>
        <Body at={1900} className="border-t border-paper bg-ink pt-[2.6cqw] font-display text-[7cqw] leading-[1.08]">
          Doing nothing was the hard part. <i>You did it.</i>
        </Body>
        {moment.fact && (
          <div className="mt-[2.6cqw]">
            <Fact at={2400}>{moment.fact}</Fact>
          </div>
        )}
      </Foot>
    </Frame>
  );
}
