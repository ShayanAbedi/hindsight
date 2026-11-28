"use client";

import { MOMENTS } from "@/lib/moments";
import { KIND_LABEL } from "@/components/slides/Holdings";
import { formatCount, momentText, numberWord, plural, shortDate } from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { Body, COLUMN, CountUp, Fade, Foot, Frame, Hero, Lead, PiecePlate, Row, Ticker, TickerHero, TilePlate, Title, Unit, Val } from "./primitives";

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The opener: the year, and the empty plate the recap is about to fill. */
export function Opener({ summary, piece }: SlideProps) {
  const { coverage, opener, mode } = summary;
  const anchor = opener.variant === "rookie" && opener.firstMomentAfterStart ? momentText(MOMENTS[opener.firstMomentAfterStart]) : null;
  const tiles = piece.tiles.length;
  return (
    <Frame label="Recap · 2026">
      <Title at={0} className="text-[11cqw]">
        {coverage.showSince ? `Since ${shortDate(coverage.start)},` : "Your"}
      </Title>
      <Hero text="2026" max={44} at={200} className="mt-[1.5cqw]" />
      <Body at={900} className="mt-[5cqw] max-w-[74cqw] text-[4.6cqw]">
        {mode === "trades" ? "Every trade you made, played back in about a minute." : "What you held, what it paid you, and how you sat through the scary days."}
      </Body>
      {anchor && (
        <Fade at={1500} as="p" className="mt-[3cqw] max-w-[76cqw] font-mono text-[3.1cqw] leading-[1.45] text-muted">
          {anchor.title
            ? `You got here just before ${anchor.title.charAt(0).toLowerCase()}${anchor.title.slice(1)}. Good timing?`
            : `You got here just before ${anchor.date}. Good timing?`}
        </Fade>
      )}

      <Foot className="flex items-end gap-[4cqw]">
        <Fade at={1200}>
          <PiecePlate piece={piece} reveal={0} size={COLUMN * 3} />
        </Fade>
        <Fade at={1600} className="min-w-0 flex-1 border-t border-paper bg-ink pt-[2cqw]">
          <p className="font-mono text-[2.5cqw] leading-[1.2] tracking-[0.09em] text-muted uppercase">Pl. 01 · empty</p>
          <p className="mt-[1.4cqw] font-display text-[6.6cqw] leading-[1.02] italic">Untitled (your year)</p>
          <p className="mt-[1.4cqw] text-[3.4cqw] leading-[1.4] text-muted">
            {capital(numberWord(tiles))} {plural(tiles, "tile")}, each drawn from your own numbers. It is whole at the end.
          </p>
        </Fade>
      </Foot>
    </Frame>
  );
}

/** Position count, the top positions, and the biggest by weight. */
export function Holdings({ summary, piece, slideId }: SlideProps) {
  const h = summary.holdings!;
  const top = h.top.slice(0, 4);
  const otherCurrency = (h.otherCurrencyPositions ?? 0) > 0 && summary.currency != null;
  return (
    <Frame label="Holdings · right now">
      <Lead>You hold</Lead>
      <Hero text={formatCount(h.positions)} className="mt-[1.5cqw]">
        <CountUp value={h.positions} at={200} dur={900} />
      </Hero>
      <Unit>{plural(h.positions, "position")}.</Unit>

      <TilePlate piece={piece} slideId={slideId} height={top.length > 2 ? 17 : 30} at={900} />

      <Foot>
        {top.map((t, i) => (
          <Row
            key={t.symbol}
            first={i === 0}
            at={1300 + i * 180}
            name={
              <>
                <Ticker symbol={t.symbol} className="text-paper" /> · {KIND_LABEL[t.kind].one}
              </>
            }
          >
            <Val>{t.weightPct}%</Val>
          </Row>
        ))}
        {(h.biggest || h.cashPct != null) && (
          <Body at={1300 + top.length * 180 + 250} className="border-t border-line bg-ink pt-[2.4cqw] text-[3.8cqw]">
            {h.biggest && (
              <>
                <Ticker symbol={h.biggest.symbol} /> is {h.biggest.weightPct}% of {otherCurrency ? `your ${summary.currency} holdings` : "everything you hold"}.
              </>
            )}
            {h.cashPct != null && h.cashPct > 0 && ` ${h.cashPct}% is sitting in cash.`}
          </Body>
        )}
      </Foot>
    </Frame>
  );
}

/** One broad fund, and about how many companies sit inside it. */
export function Lookthrough({ summary, piece, slideId }: SlideProps) {
  const lt = summary.lookthrough!;
  return (
    <Frame label="Look-through">
      <Lead>One ticker.</Lead>
      <TickerHero symbol={lt.symbol} />
      <Title at={800} className="mt-[5cqw] text-[9.4cqw]">
        About <CountUp value={lt.companies} at={1200} dur={1600} format={(n) => formatCount(n)} /> companies <i>inside it.</i>
      </Title>
      <TilePlate piece={piece} slideId={slideId} height={48} at={1200} />
    </Frame>
  );
}

/** The split by asset type. */
export function Allocation({ summary, piece, slideId }: SlideProps) {
  const slices = [...summary.allocation!.slices].sort((a, b) => b.weightPct - a.weightPct);
  const top = slices[0];
  return (
    <Frame label="Allocation · right now">
      <Lead>{top?.kind === "cash" ? "Mostly sitting in" : "Mostly"}</Lead>
      {top && (
        <>
          <Hero text={`${top.weightPct}%`} className="mt-[1.5cqw]">
            <CountUp value={top.weightPct} at={200} dur={1000} format={(n) => `${Math.round(n)}%`} />
          </Hero>
          <Unit>{KIND_LABEL[top.kind].many}.</Unit>
        </>
      )}
      <TilePlate piece={piece} slideId={slideId} height={32} at={900} />
      <Foot>
        {slices.slice(0, 5).map((s, i) => (
          <Row key={s.kind} first={i === 0} at={1400 + i * 160} name={capital(KIND_LABEL[s.kind].many)}>
            <Val>{s.weightPct}%</Val>
          </Row>
        ))}
      </Foot>
    </Frame>
  );
}
