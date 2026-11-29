"use client";

import type { ListingMoment, WorstDaysSection } from "@/lib/contracts";
import { MOMENTS } from "@/lib/moments";
import { formatCount, momentText, numberWord, plural, receipt, shortDate } from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { usePhase } from "@/components/slides/time";
import { Body, Fact, Fade, Foot, Frame, Hero, Lead, QuizReceipt, Ticker, Title, Unit, cx } from "./primitives";
import { linesFilledBy } from "./card";
import { SlideCard } from "./TraderCard";

type DayAction = WorstDaysSection["days"][number]["action"];

const ACTION_WORD: Record<DayAction, string> = { bought: "Bought", sold: "Sold", both: "Both", nothing: "Sat out", "no-data": "No data" };

/** One of the five boxes: solid for a buy, hatched for a sell, half and half for both, empty for sitting out. */
function DayBox({ action, at }: { action: DayAction; at: number }) {
  const p = usePhase(at, 450);
  const hatch = { backgroundImage: "repeating-linear-gradient(135deg, var(--paper) 0 1px, transparent 1px 5px)" };
  return (
    <div className={cx("relative h-[15cqw] overflow-hidden border bg-panel", action === "no-data" ? "border-dashed border-line" : "border-paper")}>
      {action === "bought" && <span className="absolute inset-0 origin-bottom bg-paper" style={{ transform: `scaleY(${p})` }} />}
      {action === "sold" && <span className="absolute inset-0" style={{ ...hatch, opacity: p }} />}
      {action === "both" && (
        <>
          <span className="absolute inset-y-0 left-0 w-1/2 origin-bottom bg-paper" style={{ transform: `scaleY(${p})` }} />
          <span className="absolute inset-y-0 right-0 w-1/2" style={{ ...hatch, opacity: p }} />
        </>
      )}
    </div>
  );
}

/**
 * The year's five worst days for the S&P 500, each marked bought, sold or sat
 * out. "Did nothing" is a result, never a reason to skip. The section is
 * listed only with complete history, so "sat out" is a claim the data backs.
 */
export function WorstDays({ summary, slideId }: SlideProps) {
  const wd = summary.worstDays!;
  const days = [...wd.days].sort((a, b) => a.date.localeCompare(b.date));
  const known = days.filter((d) => d.action !== "no-data").length;
  const ofThe = known === wd.days.length ? `the ${numberWord(known)} worst days` : `the ${numberWord(known)} worst days we can see`;
  const nov5 = wd.days.find((d) => d.date === MOMENTS["nov5-selloff"].date);
  const quiz = wd.quiz && nov5 && nov5.action !== "no-data" ? receipt(wd.quiz, { action: nov5.action }) : null;
  const alone = !quiz && linesFilledBy(summary, slideId).length === 0;

  return (
    <Frame label={`The ${numberWord(wd.days.length)} worst days · 2026`} summary={summary} slideId={slideId}>
      <Title at={0} className="text-[9.6cqw]">
        {wd.bought > 0 ? (
          <>
            You bought on <i>{wd.bought === known ? "all" : numberWord(wd.bought)}</i> of {ofThe}.
          </>
        ) : wd.sold > 0 ? (
          <>
            You sold on <i>{wd.sold === known ? "all" : numberWord(wd.sold)}</i> of {ofThe}.
          </>
        ) : (
          <>
            You sat out <i>{known === 1 ? "the worst day" : `all ${numberWord(known)}`}</i>
            {known === 1 ? " we can see." : known === wd.days.length ? " worst days." : " worst days we can see."}
          </>
        )}
      </Title>

      {/* With no card line and no receipt below, the days take the middle of the slide. */}
      <div className={cx(alone && "my-auto")}>
      <div className="mt-[5cqw] flex gap-[1.8cqw]">
        {days.map((d, i) => (
          <div key={d.date} className="min-w-0 flex-1">
            <DayBox action={d.action} at={600 + i * 260} />
            <Fade at={600 + i * 260} className="mt-[1.6cqw] font-mono text-[2.3cqw] leading-[1.3] tracking-[0.05em] uppercase">
              <p>{shortDate(d.date)}</p>
              <p className="text-muted">{ACTION_WORD[d.action]}</p>
              <p className="text-muted">{d.movePct.toFixed(1).replace("-", "−")}%</p>
            </Fade>
          </div>
        ))}
      </div>
      <Fade at={2000} as="p" className="mt-[2.4cqw] font-mono text-[2.5cqw] leading-[1.3] text-muted">
        The S&amp;P 500&apos;s move that day. Solid: you bought. Hatched: you sold. Empty: you sat out.
      </Fade>
      </div>

      <Foot>
        {quiz && (
          <div className="mb-[3.4cqw]">
            <QuizReceipt {...quiz} at={2300} />
          </div>
        )}
        <SlideCard summary={summary} slideId={slideId} at={2600} />
      </Foot>
    </Frame>
  );
}

const LISTING_MOMENT = { SPCX: "spcx-listing", ANT: "ant-listing" } as const;

/** Day of the year as a share of it, read from the date-only string. */
function yearShare(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return ((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / (Date.UTC(y, 11, 31) - Date.UTC(y, 0, 1))) * 100;
}

/** SPCX and ANT: day-one trade, first action, still holds, quiz receipts. */
export function Listings({ summary, slideId }: SlideProps) {
  const listings = summary.listings!;
  const dayOne = listings.some((l) => l.tradedOnListingDay);
  // "Never traded it" is a claim about absence, so it needs complete history that reaches back to the listing.
  const historyComplete = summary.status === "complete" && summary.notices.accountsWithoutHistory === 0;
  const p = usePhase(500, 700);
  return (
    <Frame label="New listings · 2026" summary={summary} slideId={slideId}>
      <Title at={0} className="text-[9.4cqw]">
        {dayOne ? (
          <>
            You were there <i>on day one.</i>
          </>
        ) : (
          "The year's big listings."
        )}
      </Title>

      {/* The year as a line, with each listing day on it: a solid square where they traded that day. */}
      <div aria-hidden className="relative mt-[6cqw] h-[10cqw]" style={{ opacity: p }}>
        <div className="absolute inset-x-0 top-[2cqw] h-px bg-paper/40" />
        {listings.map((l) => {
          const at = yearShare(MOMENTS[LISTING_MOMENT[l.symbol]].date);
          return (
            <div key={l.symbol} className="absolute top-0" style={{ left: `${at}%` }}>
              <span className={cx("absolute top-[0.2cqw] left-0 size-[3.6cqw] -translate-x-1/2", l.tradedOnListingDay ? "bg-paper" : "border border-paper bg-panel")} />
              <span className={cx("absolute top-[5.4cqw] font-mono text-[2.4cqw] leading-none tracking-[0.06em] whitespace-nowrap uppercase", at > 75 ? "right-0 translate-x-[1.8cqw]" : "-translate-x-1/2")}>{l.symbol}</span>
            </div>
          );
        })}
      </div>

      <Foot>
        {listings.map((l, i) => (
          <ListingEntry
            key={l.symbol}
            listing={l}
            first={i === 0}
            at={900 + i * 1000}
            canClaimNoTrades={historyComplete && summary.coverage.start <= MOMENTS[LISTING_MOMENT[l.symbol]].date}
          />
        ))}
        <SlideCard summary={summary} slideId={slideId} />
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

/** Weekdays from one date to another, both included. */
function weekdays(start: string, end: string): number {
  const [ys, ms, ds] = start.split("-").map(Number);
  const [ye, me, de] = end.split("-").map(Number);
  let count = 0;
  for (let t = Date.UTC(ys, ms - 1, ds); t <= Date.UTC(ye, me - 1, de); t += 86_400_000) {
    const day = new Date(t).getUTCDay();
    if (day !== 0 && day !== 6) count++;
  }
  return count;
}

/** Zero sells through the autumn window. Doing nothing is the result. */
export function HeldThrough({ summary, slideId }: SlideProps) {
  const ht = summary.heldThrough!;
  const window = MOMENTS["correction-window"];
  const moment = momentText(window);
  const range = `${moment.date} – ${moment.endDate ?? ""}`;
  const days = Math.min(60, weekdays(window.date, window.endDate ?? window.date));
  const draw = usePhase(1100, 1400);
  return (
    <Frame label={moment.title ? `${range} · ${moment.title}` : range} summary={summary} slideId={slideId}>
      <Lead>
        From {moment.date} to {moment.endDate}, you sold
      </Lead>
      <div className="mt-[1.2cqw] flex items-end gap-[3.4cqw]">
        <Hero text="0" max={32} />
        <Unit at={600} className="mb-[-0.4cqw] text-[10cqw]">
          things.
        </Unit>
      </div>
      <Body at={1000} className="mt-[3.4cqw] text-[4.2cqw]">
        {ht.positionsHeld === 1 ? "You held your position through every one of those days." : `You held all ${formatCount(ht.positionsHeld)} positions through every one of those days.`}
      </Body>

      {/* One box a weekday across the window, every one of them empty, on one unbroken line. */}
      <div aria-hidden className="mt-[5cqw]">
        <div className="flex gap-[0.5cqw]">
          {Array.from({ length: days }, (_, i) => (
            <span key={i} className="h-[2.4cqw] flex-1 border border-paper/45" style={{ opacity: draw * days > i ? 1 : 0 }} />
          ))}
        </div>
        <div className="mt-[1.2cqw] h-[0.8cqw] origin-left bg-paper" style={{ transform: `scaleX(${draw})` }} />
        <p className="mt-[1.4cqw] flex justify-between font-mono text-[2.4cqw] leading-none tracking-[0.06em] text-muted uppercase">
          <span>{moment.date}</span>
          <span>No sells</span>
          <span>{moment.endDate}</span>
        </p>
      </div>

      <Fade at={1900} as="p" className="mt-[4cqw] font-display text-[6.4cqw] leading-[1.08]">
        Doing nothing was the hard part. <i>You did it.</i>
      </Fade>
      {moment.fact && (
        <div className="mt-[2cqw]">
          <Fact at={2300}>{moment.fact}</Fact>
        </div>
      )}

      <Foot>
        <SlideCard summary={summary} slideId={slideId} at={2600} />
      </Foot>
    </Frame>
  );
}
