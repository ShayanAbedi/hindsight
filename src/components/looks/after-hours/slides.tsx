"use client";

import type { BigDaySection, ListingMoment, RecapSummary } from "@/lib/contracts";
import { MOMENTS } from "@/lib/moments";
import { tileFor } from "@/lib/piece";
import { KIND_LABEL } from "@/components/slides/Holdings";
import {
  bigDayVerb,
  formatCount,
  formatMoney,
  momentText,
  monthName,
  numberWord,
  ordinal,
  periodLabel,
  plural,
  receipt,
  shortDate,
} from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { Eyebrow, Fade, Framed, Hero, Money, Placard, PrivateNote, QuizLine, Room, Ticker, tileDetail } from "./parts";

/**
 * The After Hours slides. Each one hangs its own tile of the person's piece
 * in a frame drawn in light, reads the slide's numbers out on a placard, and
 * keeps the default slides' copy rules (via `format.ts`).
 */

/** The tile this slide adds to the piece, and its placard detail line. */
function useTile({ piece, slideId }: SlideProps) {
  const tile = tileFor(piece, slideId);
  return { tile, label: tile?.label ?? "", detail: tileDetail(piece, tile) };
}

// --- Opener ----------------------------------------------------------------

export function Opener({ summary, piece }: SlideProps) {
  const { coverage, opener, mode } = summary;
  const anchor = opener.variant === "rookie" && opener.firstMomentAfterStart ? momentText(MOMENTS[opener.firstMomentAfterStart]) : null;
  return (
    <Room>
      <Eyebrow>Recap · {summary.year}</Eyebrow>
      <Framed piece={piece} whole reveal={0} maxW={58} maxH={58} title="An empty frame, waiting for your year" />
      <Fade at={300} className="ah-gap">
        <p className="ah-lead">{coverage.showSince ? `Since ${shortDate(coverage.start)},` : "Your"}</p>
        <p className="ah-hero" style={{ fontSize: "32cqw" }}>
          {summary.year}
        </p>
      </Fade>
      <Fade at={900} as="p" className="ah-body">
        {mode === "trades" ? "Every trade you made, played back in about a minute." : "What you held, what it paid you, and how you sat through the scary days."}
      </Fade>
      {anchor && (
        <Fade at={1500} as="p" className="ah-note">
          {anchor.title
            ? `You got here just before ${anchor.title.charAt(0).toLowerCase()}${anchor.title.slice(1)}. Good timing?`
            : `You got here just before ${anchor.date}. Good timing?`}
        </Fade>
      )}
      <Placard at={1800} className="ah-push" title="Untitled (your year)" detail={`${piece.tiles.length} tiles, one for each slide. It is finished at the end.`} />
    </Room>
  );
}

// --- Holdings --------------------------------------------------------------

export function Holdings(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const h = summary.holdings!;
  const top = h.top.slice(0, 3);
  const otherCurrency = (h.otherCurrencyPositions ?? 0) > 0 && summary.currency != null;
  return (
    <Room>
      <Eyebrow>Holdings · right now</Eyebrow>
      <Framed piece={piece} tile={tile} maxH={24} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">You hold</p>
        <div className="ah-hero-line">
          <Hero text={formatCount(h.positions)} max={30} />
          <span className="ah-unit">{plural(h.positions, "position")}.</span>
        </div>
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        <ul className="ah-rows">
          {top.map((t) => (
            <li key={t.symbol}>
              <Ticker symbol={t.symbol} />
              <span className="ah-row-meta">{KIND_LABEL[t.kind].one}</span>
              <span className="ah-row-num">{t.weightPct}%</span>
            </li>
          ))}
        </ul>
        {(h.biggest || h.cashPct != null) && (
          <p className="ah-pbody">
            {h.biggest && (
              <>
                <Ticker symbol={h.biggest.symbol} /> is {h.biggest.weightPct}% of {otherCurrency ? `your ${summary.currency} holdings` : "everything you hold"}.
              </>
            )}
            {h.cashPct != null && h.cashPct > 0 && ` ${h.cashPct}% is sitting in cash.`}
          </p>
        )}
      </Placard>
    </Room>
  );
}

// --- Look-through ----------------------------------------------------------

export function Lookthrough(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const lt = summary.lookthrough!;
  return (
    <Room>
      <Eyebrow>Look-through</Eyebrow>
      <Framed piece={piece} tile={tile} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">One ticker.</p>
        <Hero text={lt.symbol} sans max={22} em={0.66} />
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        <p className="ah-pbody ah-pbody-lg">About {formatCount(lt.companies)} companies inside it.</p>
      </Placard>
    </Room>
  );
}

// --- Allocation ------------------------------------------------------------

export function Allocation(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const slices = [...summary.allocation!.slices].sort((a, b) => b.weightPct - a.weightPct);
  const top = slices[0];
  return (
    <Room>
      <Eyebrow>Allocation · right now</Eyebrow>
      <Framed piece={piece} tile={tile} maxH={26} />
      {top && (
        <Fade at={200} className="ah-gap">
          <p className="ah-lead">{top.kind === "cash" ? "Mostly sitting in" : "Mostly"}</p>
          <div className="ah-hero-line">
            <Hero text={`${top.weightPct}%`} max={30} />
            <span className="ah-unit">{KIND_LABEL[top.kind].many}.</span>
          </div>
        </Fade>
      )}
      <Placard className="ah-push" title={label} detail={detail}>
        <ul className="ah-rows">
          {slices.slice(0, 5).map((s) => (
            <li key={s.kind}>
              <span>{KIND_LABEL[s.kind].many.charAt(0).toUpperCase() + KIND_LABEL[s.kind].many.slice(1)}</span>
              <span className="ah-row-meta" />
              <span className="ah-row-num">{s.weightPct}%</span>
            </li>
          ))}
        </ul>
      </Placard>
    </Room>
  );
}

// --- Trade count -----------------------------------------------------------

export function TradeCount(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const tc = summary.tradeCount!;
  return (
    <Room>
      <Eyebrow>Trades · {periodLabel(summary.coverage)}</Eyebrow>
      <Framed piece={piece} tile={tile} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">You made</p>
        <Hero text={formatCount(tc.trades)} max={40} />
        <p className="ah-unit ah-unit-under">{plural(tc.trades, "trade")}.</p>
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        <div className="ah-stats">
          <p>
            <span className="ah-stat">{formatCount(tc.buys)}</span>
            <span className="ah-stat-label">{plural(tc.buys, "Buy")}</span>
          </p>
          <p>
            <span className="ah-stat">{formatCount(tc.sells)}</span>
            <span className="ah-stat-label">{plural(tc.sells, "Sell")}</span>
          </p>
          <p>
            <span className="ah-stat">{formatCount(tc.tickers)}</span>
            <span className="ah-stat-label">{plural(tc.tickers, "Ticker")}</span>
          </p>
        </div>
        {tc.otherCurrencyTrades > 0 && (
          <p className="ah-pnote">
            Includes {formatCount(tc.otherCurrencyTrades)} {plural(tc.otherCurrencyTrades, "trade")} in other currencies.
          </p>
        )}
      </Placard>
    </Room>
  );
}

// --- Year picture ----------------------------------------------------------

const pad = (n: number) => String(n).padStart(2, "0");

function MonthGrid({ summary, month, counts, busiestDay }: { summary: RecapSummary; month: number; counts: Map<string, number>; busiestDay: string }) {
  const year = summary.year;
  const lead = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const busiest = summary.yearPicture!.busiestMonth.month === month;
  return (
    <div className={busiest ? "ah-month is-busiest" : "ah-month"}>
      <p>{monthName(month, "short")}</p>
      <div className="ah-days">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`l${i}`} className="is-blank" />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const iso = `${year}-${pad(month + 1)}-${pad(i + 1)}`;
          const covered = iso >= summary.coverage.start && iso <= summary.coverage.end;
          const n = counts.get(iso) ?? 0;
          return <span key={iso} className={iso === busiestDay ? "is-top" : n > 0 ? "is-trade" : covered ? "" : "is-blank"} />;
        })}
      </div>
    </div>
  );
}

export function YearPicture(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const yp = summary.yearPicture!;
  const counts = new Map(yp.days.map((d) => [d.date, d.trades]));
  return (
    <Room>
      <div className="ah-head-row">
        <div>
          <Eyebrow>Trade days · {periodLabel(summary.coverage)}</Eyebrow>
          <Fade at={150}>
            <p className="ah-lead">You traded on</p>
            <div className="ah-hero-line">
              <Hero text={formatCount(yp.tradingDays)} max={22} budget={40} />
              <span className="ah-unit">{plural(yp.tradingDays, "day")}.</span>
            </div>
          </Fade>
        </div>
        <Framed piece={piece} tile={tile} maxW={30} maxH={30} className="ah-frame-side" />
      </div>
      <Fade at={600} className="ah-cal">
        {Array.from({ length: 12 }, (_, m) => (
          <MonthGrid key={m} summary={summary} month={m} counts={counts} busiestDay={yp.busiestDay.date} />
        ))}
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        <div className="ah-stats ah-stats-2">
          <p>
            <span className="ah-stat-label">Busiest month</span>
            <span className="ah-stat">{monthName(yp.busiestMonth.month)}</span>
            <span className="ah-stat-label">
              {formatCount(yp.busiestMonth.trades)} {plural(yp.busiestMonth.trades, "trade")}
            </span>
          </p>
          <p>
            <span className="ah-stat-label">Busiest day</span>
            <span className="ah-stat">{shortDate(yp.busiestDay.date)}</span>
            <span className="ah-stat-label">
              {formatCount(yp.busiestDay.trades)} {plural(yp.busiestDay.trades, "trade")}
            </span>
          </p>
        </div>
      </Placard>
    </Room>
  );
}

// --- Top tickers -----------------------------------------------------------

export function TopTickers(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const top = summary.topTickers!.slice(0, 5);
  return (
    <Room>
      <div className="ah-head-row">
        <div>
          <Eyebrow>Top tickers · {periodLabel(summary.coverage)}</Eyebrow>
          <Fade at={150} as="p" className="ah-title">
            Your top {numberWord(top.length)}
          </Fade>
        </div>
        <Framed piece={piece} tile={tile} maxW={30} maxH={30} className="ah-frame-side" />
      </div>
      <ol className="ah-ranks">
        {top.map((t, i) => (
          <Fade key={t.symbol} at={500 + (top.length - 1 - i) * 400} as="li" className={i === 0 ? "is-first" : ""}>
            <span className="ah-rank">{i + 1}</span>
            <Ticker symbol={t.symbol} />
            <span className="ah-rank-meta">
              <b>{formatCount(t.trades)}</b> {plural(t.trades, "trade")} · {t.sharePct}%
            </span>
          </Fade>
        ))}
      </ol>
      <Placard className="ah-push" at={2600} title={label} detail={detail} />
    </Room>
  );
}

// --- Couldn't quit ---------------------------------------------------------

export function CouldntQuit(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const cq = summary.couldntQuit!;
  const flip = cq.fastestFlip;
  return (
    <Room>
      <Eyebrow>Round trips · {periodLabel(summary.coverage)}</Eyebrow>
      <Framed piece={piece} tile={tile} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">{cq.roundTrips >= 3 ? "You couldn't quit" : "In and out of"}</p>
        <Hero text={cq.symbol} sans max={22} em={0.66} />
        <p className="ah-body">
          <span className="ah-inline-num">{formatCount(cq.roundTrips)}</span> round {plural(cq.roundTrips, "trip")}. Bought, sold, bought again.
        </p>
      </Fade>
      {flip && (
        <Placard className="ah-push" title={label} detail={detail}>
          <p className="ah-pbody">
            Fastest flip: <Ticker symbol={flip.symbol} />
            {flip.days === 0 ? ", bought and sold the same day." : `, in and out in ${numberWord(flip.days)} ${plural(flip.days, "day")}.`}
          </p>
        </Placard>
      )}
      {!flip && <Placard className="ah-push" title={label} detail={detail} />}
    </Room>
  );
}

// --- Biggest buy -----------------------------------------------------------

export function BiggestBuy(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const bb = summary.biggestBuy!;
  const money = formatMoney(bb.amount, bb.currency);
  return (
    <Room>
      <Eyebrow>Biggest buy · {periodLabel(summary.coverage)}</Eyebrow>
      <Framed piece={piece} tile={tile} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">Your biggest single buy</p>
        <Hero text={bb.symbol} sans max={22} em={0.66} />
        <p className="ah-body">{shortDate(bb.date)}</p>
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        <p className="ah-stat ah-stat-money" style={{ fontSize: `${Math.min(11, 80 / (money.text.length * 0.6))}cqw` }}>
          <Money amount={bb.amount} currency={bb.currency} />
        </p>
        <PrivateNote at={1900} />
      </Placard>
    </Room>
  );
}

// --- Options ---------------------------------------------------------------

export function Options(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const o = summary.options!;
  return (
    <Room>
      <Eyebrow>Options · {periodLabel(summary.coverage)}</Eyebrow>
      <Framed piece={piece} tile={tile} maxH={24} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">You made</p>
        <div className="ah-hero-line">
          <Hero text={formatCount(o.trades)} max={30} budget={50} />
          <span className="ah-unit">options {plural(o.trades, "trade")}.</span>
        </div>
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        <div className="ah-split" aria-hidden>
          <span style={{ width: `${o.callsPct}%` }} />
          <span style={{ width: `${o.putsPct}%` }} />
        </div>
        <p className="ah-split-key">
          <span>{o.callsPct}% calls</span>
          <span>{o.putsPct}% puts</span>
        </p>
        <div className="ah-stats ah-stats-2">
          <p>
            <span className="ah-stat">{o.soldToOpenPct}%</span>
            <span className="ah-stat-label">Sold to open</span>
          </p>
          {o.topUnderlying && (
            <p>
              <span className="ah-stat">
                <Ticker symbol={o.topUnderlying} />
              </span>
              <span className="ah-stat-label">Mostly on</span>
            </p>
          )}
        </div>
        {o.sameWeekExpiries > 0 && (
          <p className="ah-pnote">
            {formatCount(o.sameWeekExpiries)} {plural(o.sameWeekExpiries, "contract")} opened and expired in the same week.
          </p>
        )}
      </Placard>
    </Room>
  );
}

// --- Nov 5 and Nov 23 ------------------------------------------------------

function BigDay({ props, day, which }: { props: SlideProps; day: BigDaySection; which: "nov5" | "nov23" }) {
  const { piece } = props;
  const { tile, label, detail } = useTile(props);
  const moment = momentText(MOMENTS[which === "nov5" ? "nov5-selloff" : "nov23-rebound"]);
  const count = day.action === "bought" ? day.buys : day.action === "sold" ? day.sells : day.buys + day.sells;
  const nothing = day.action === "nothing";
  const quiz = day.quiz ? receipt(day.quiz, day) : null;
  return (
    <Room>
      <Eyebrow>{moment.title ? `${moment.date} · ${moment.title}` : `${moment.date}, 2026`}</Eyebrow>
      <Framed piece={piece} tile={tile} maxH={22} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">On {moment.date}, you made</p>
        <div className="ah-hero-line">
          <Hero text={nothing ? "0" : formatCount(count)} max={30} budget={40} />
          <span className="ah-unit">{nothing ? "trades." : `${bigDayVerb(day)}.`}</span>
        </div>
        {nothing ? (
          <p className="ah-body">{which === "nov5" ? "No panic, no heroics. Doing nothing was the move." : "No chasing, no fear of missing out. Sitting still counts."}</p>
        ) : (
          <p className="ah-body">
            {day.action === "both" && `${formatCount(day.buys)} ${day.buys === 1 ? "buy" : "buys"}, ${formatCount(day.sells)} ${day.sells === 1 ? "sell" : "sells"}. `}
            {day.tickers.map((t, i) => (
              <span key={t}>
                {i > 0 && ", "}
                <Ticker symbol={t} />
              </span>
            ))}
          </p>
        )}
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        {moment.fact && <p className="ah-pbody">{moment.fact}</p>}
        {quiz && <QuizLine {...quiz} />}
      </Placard>
    </Room>
  );
}

export function Nov5(props: SlideProps) {
  return <BigDay props={props} day={props.summary.nov5!} which="nov5" />;
}

export function Nov23(props: SlideProps) {
  return <BigDay props={props} day={props.summary.nov23!} which="nov23" />;
}

// --- Listings --------------------------------------------------------------

const LISTING_MOMENT = { SPCX: "spcx-listing", ANT: "ant-listing" } as const;

function ListingCard({ listing: l, at, canClaimNoTrades }: { listing: ListingMoment; at: number; canClaimNoTrades: boolean }) {
  const moment = momentText(MOMENTS[LISTING_MOMENT[l.symbol]]);
  const quiz = l.quiz ? receipt(l.quiz, { action: l.tradedOnListingDay && l.firstAction ? l.firstAction : "nothing" }) : null;
  const lines: string[] = [];
  if (l.firstTradeDate && l.firstAction) {
    lines.push(l.tradedOnListingDay ? `Day one: you ${l.firstAction}.` : `First ${l.firstAction === "bought" ? "buy" : "sell"}: ${shortDate(l.firstTradeDate)}.`);
  }
  if (l.trades > 0) lines.push(`${formatCount(l.trades)} ${plural(l.trades, "trade")} in all.`);
  lines.push(l.holdsNow ? "Still holding." : l.trades > 0 ? "Not holding now." : "Not holding.");
  if (l.trades === 0 && l.holdsNow) lines.splice(0, lines.length, "You hold it.", ...(canClaimNoTrades ? ["Never traded it."] : []));
  return (
    <Fade at={at} className="ah-listing">
      <p className="ah-listing-head">
        <Ticker symbol={l.symbol} />
        <span className="ah-row-meta">
          Listed {moment.date}
          {l.tradedOnListingDay ? " · day one" : ""}
        </span>
      </p>
      <p className="ah-pbody">{lines.join(" ")}</p>
      {quiz && <QuizLine {...quiz} />}
    </Fade>
  );
}

export function Listings(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const listings = summary.listings!;
  const dayOne = listings.some((l) => l.tradedOnListingDay);
  // "Never traded it" is a claim about absence, so it needs complete history that reaches back to the listing.
  const historyComplete = summary.status === "complete" && summary.notices.accountsWithoutHistory === 0;
  return (
    <Room>
      <div className="ah-head-row">
        <div>
          <Eyebrow>New listings · 2026</Eyebrow>
          <Fade at={150} as="p" className="ah-title">
            {dayOne ? "You were there on day one." : "The year's big listings."}
          </Fade>
        </div>
        <Framed piece={piece} tile={tile} maxW={24} maxH={24} className="ah-frame-side" />
      </div>
      <div className="ah-listings">
        {listings.map((l, i) => (
          <ListingCard
            key={l.symbol}
            listing={l}
            at={600 + i * 900}
            canClaimNoTrades={historyComplete && summary.coverage.start <= MOMENTS[LISTING_MOMENT[l.symbol]].date}
          />
        ))}
      </div>
      <Placard className="ah-push" at={2600} title={label} detail={detail} />
    </Room>
  );
}

// --- Autopilot -------------------------------------------------------------

const CADENCE = { weekly: "every week", biweekly: "every two weeks", monthly: "every month" } as const;

export function Autopilot(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const ap = summary.autopilot!;
  return (
    <Room>
      <Eyebrow>Autopilot · {periodLabel(summary.coverage)}</Eyebrow>
      <Framed piece={piece} tile={tile} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">On autopilot:</p>
        <Hero text={ap.symbol} sans max={22} em={0.66} />
        <p className="ah-body">
          {formatCount(ap.buys)} {plural(ap.buys, "buy")}, {CADENCE[ap.cadence]}
          {ap.typicalDayOfMonth ? `, usually around the ${ordinal(ap.typicalDayOfMonth)}` : ""}.
        </p>
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        <p className="ah-pbody">Set it and forget it. The hardest strategy to stick to.</p>
      </Placard>
    </Room>
  );
}

// --- Held through ----------------------------------------------------------

export function HeldThrough(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const ht = summary.heldThrough!;
  const moment = momentText(MOMENTS["correction-window"]);
  const range = `${moment.date} – ${moment.endDate ?? ""}`;
  return (
    <Room>
      <Eyebrow>{moment.title ? `${range} · ${moment.title}` : range}</Eyebrow>
      <Framed piece={piece} tile={tile} maxH={26} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">
          From {moment.date} to {moment.endDate}, you sold
        </p>
        <div className="ah-hero-line">
          <Hero text="0" max={30} />
          <span className="ah-unit">things.</span>
        </div>
        <p className="ah-body">
          {ht.positionsHeld === 1
            ? "You held your position through every one of those days."
            : `You held all ${formatCount(ht.positionsHeld)} positions through every one of those days.`}
        </p>
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        <p className="ah-pbody">Doing nothing was the hard part. You did it.</p>
        {moment.fact && <p className="ah-pnote">{moment.fact}</p>}
      </Placard>
    </Room>
  );
}

// --- Dividends -------------------------------------------------------------

export function Dividends(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const d = summary.dividends!;
  return (
    <Room>
      <Eyebrow>Dividends · {periodLabel(summary.coverage)}</Eyebrow>
      <Framed piece={piece} tile={tile} maxH={26} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">You got paid</p>
        <div className="ah-hero-line">
          <Hero text={formatCount(d.payments)} max={30} budget={40} />
          <span className="ah-unit">{d.payments === 1 ? "time." : "times."}</span>
        </div>
        <p className="ah-body">
          From {numberWord(d.payers)} {plural(d.payers, "payer")}
          {d.topPayer ? (
            <>
              , mostly <Ticker symbol={d.topPayer} />
            </>
          ) : null}
          .{d.reinvestments > 0 ? ` ${formatCount(d.reinvestments)} reinvested.` : ""}
          {d.everyNDays != null && ` A payout every ${formatCount(d.everyNDays)} ${plural(d.everyNDays, "day")}.`}
        </p>
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        <p className="ah-stat-label">Total</p>
        <p className="ah-stat ah-stat-money">
          <Money amount={d.total} currency={d.currency} />
        </p>
        <PrivateNote at={2200} />
      </Placard>
    </Room>
  );
}

// --- Fees ------------------------------------------------------------------

export function Fees(props: SlideProps) {
  const { summary, piece } = props;
  const { tile, label, detail } = useTile(props);
  const f = summary.fees!;
  const money = formatMoney(f.total, f.currency);
  return (
    <Room>
      <Eyebrow>Fees · {periodLabel(summary.coverage)}</Eyebrow>
      <Framed piece={piece} tile={tile} />
      <Fade at={200} className="ah-gap">
        <p className="ah-lead">You paid at least</p>
        <Hero text={`${money.text}${money.code ? "  " : ""}`} max={26}>
          <Money amount={f.total} currency={f.currency} />
        </Hero>
        <p className="ah-unit ah-unit-under">in fees.</p>
      </Fade>
      <Placard className="ah-push" title={label} detail={detail}>
        <p className="ah-pbody">
          Across {formatCount(f.count)} {plural(f.count, "charge")}. Brokerages don&apos;t always report fees, so the real number could be higher.
        </p>
        <PrivateNote at={2000} />
      </Placard>
    </Room>
  );
}

// --- Finale ----------------------------------------------------------------

function finaleStats(s: RecapSummary): { label: string; value: string; mono?: boolean }[] {
  if (s.mode === "trades" && s.tradeCount) {
    const stats: { label: string; value: string; mono?: boolean }[] = [{ label: plural(s.tradeCount.trades, "Trade"), value: formatCount(s.tradeCount.trades) }];
    const top = s.topTickers?.[0]?.symbol;
    if (top) stats.push({ label: "Top ticker", value: top, mono: true });
    if (s.yearPicture) stats.push({ label: "Busiest", value: monthName(s.yearPicture.busiestMonth.month, "short") });
    return stats;
  }
  const stats: { label: string; value: string; mono?: boolean }[] = [];
  if (s.holdings) stats.push({ label: plural(s.holdings.positions, "Position"), value: formatCount(s.holdings.positions) });
  if (s.holdings?.biggest) stats.push({ label: "Biggest", value: s.holdings.biggest.symbol, mono: true });
  if (s.dividends) stats.push({ label: plural(s.dividends.payments, "Payout"), value: formatCount(s.dividends.payments) });
  return stats;
}

export function Finale({ summary, piece, demo }: SlideProps) {
  const name = summary.archetype.name;
  const longest = Math.max(...name.split(" ").map((w) => w.length));
  const size = Math.min(11, 84 / (longest * 0.5));
  const stats = finaleStats(summary);
  return (
    <Room>
      <Eyebrow>Your archetype · {periodLabel(summary.coverage)}</Eyebrow>
      <Framed piece={piece} whole maxW={60} maxH={60} title={`Your piece, ${name}`} />
      <Fade at={500} className="ah-gap">
        <p className="ah-name" style={{ fontSize: `${size}cqw` }}>
          {name}
        </p>
        <p className="ah-pdetail">
          {summary.year}. {piece.tiles.length} tiles, from the {summary.mode === "trades" ? "trades" : "holdings"}.
        </p>
      </Fade>
      <Fade at={1300} as="p" className="ah-roast">
        {summary.roast.text}
      </Fade>
      <Fade at={2100} className="ah-stats ah-stats-end ah-push">
        {stats.map((s) => (
          <p key={s.label}>
            <span className={s.mono ? "ah-stat ah-stat-ticker" : "ah-stat"}>{s.value}</span>
            <span className="ah-stat-label">{s.label}</span>
          </p>
        ))}
      </Fade>
      {(demo || summary.coverage.showSince) && (
        <Fade at={2600} as="p" className="ah-sample">
          {demo ? "Sample data" : ""}
          {demo && summary.coverage.showSince ? " · " : ""}
          {summary.coverage.showSince ? `Data ${periodLabel(summary.coverage)}` : ""}
        </Fade>
      )}
    </Room>
  );
}
