"use client";

import { KIND_LABEL } from "@/components/slides/format";
import { formatCount, numberWord, plural, shortDate } from "@/components/slides/format";
import type { SlideProps } from "@/components/slides/types";
import { usePhase } from "@/components/slides/time";
import { ABOVE_TAP_SURFACE, useGuess } from "@/components/player/guess";
import { Body, CountUp, Fade, Foot, Frame, Hero, Lead, Row, Ticker, TickerHero, Title, Unit, Val, cx } from "./primitives";
import { SlideCard } from "./TraderCard";

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Three choices for "how many trades?". A tap is the choice's own: it sits above the player's tap surface. */
function GuessChoices({ options }: { options: [number, number, number] }) {
  const { choice, choose } = useGuess();
  const p = usePhase(900, 500);
  const shown = p >= 0.5;
  return (
    <div className="mt-[7cqw]">
      <p className="font-display text-[8cqw] leading-[1.04] italic" style={{ opacity: p }}>
        How many trades do you think you made?
      </p>
      <div className="mt-[4cqw] flex gap-[2.4cqw]" role="group" aria-label="Your guess">
        {options.map((n, i) => (
          <button
            key={n}
            type="button"
            onClick={() => choose(i)}
            aria-pressed={choice === i}
            // Not tappable until it can be seen: a tap during the lead-in goes to the player and cuts to the question.
            disabled={!shown}
            className={cx(
              ABOVE_TAP_SURFACE,
              !shown && "pointer-events-none",
              "flex h-[18cqw] min-h-[44px] flex-1 cursor-pointer items-center justify-center border border-paper font-display text-[9cqw] leading-none tabular-nums",
              choice === i ? "bg-paper text-ink" : "bg-panel text-paper",
            )}
            style={{ opacity: p }}
          >
            {formatCount(n)}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {choice === null ? "" : `Noted: ${formatCount(options[choice])}.`}
      </p>
    </div>
  );
}

/** The opener: the year, and the guess when there are trades to guess. */
export function Opener({ summary, slideId }: SlideProps) {
  const { coverage, mode } = summary;
  const guess = summary.guess && summary.tradeCount ? summary.guess : null;
  return (
    <Frame label="Recap · 2026" summary={summary} slideId={slideId}>
      <Title at={0} className="text-[10cqw]">
        {coverage.showSince ? `Since ${shortDate(coverage.start)},` : "Your"}
      </Title>
      <Hero text="2026" max={guess ? 36 : 42} at={200} className="mt-[1.4cqw]" />
      {!guess && (
        <Body at={900} className="mt-[5cqw] max-w-[76cqw] text-[5cqw]">
          {mode === "trades" ? "Every trade you made, played back." : "What you held, and how you sat through the scary days."}
        </Body>
      )}

      {guess && <GuessChoices options={guess.options} />}

      <Foot>
        <SlideCard summary={summary} slideId={slideId} at={1700} />
      </Foot>
    </Frame>
  );
}

/** Position count, the top positions by weight, and dividends as a rhythm. */
export function Holdings({ summary, slideId }: SlideProps) {
  const h = summary.holdings!;
  const d = summary.dividends;
  const top = h.top.slice(0, 3);
  const grow = usePhase(900, 900);
  const shown = h.top.slice(0, 5);
  const rest = Math.max(0, 100 - shown.reduce((sum, t) => sum + t.weightPct, 0));
  return (
    <Frame label="Holdings · right now" summary={summary} slideId={slideId}>
      <Lead>You hold</Lead>
      <div className="mt-[1.2cqw] flex items-end gap-[3cqw]">
        <Hero text={formatCount(h.positions)} max={26}>
          <CountUp value={h.positions} at={200} dur={900} />
        </Hero>
        <Unit className="mb-[-0.4cqw] text-[9.6cqw]">{plural(h.positions, "position")}.</Unit>
      </div>

      {/* Everything held, as one bar cut by weight: the top positions, then the rest. */}
      <div aria-hidden className="mt-[4cqw] flex h-[4.4cqw] shrink-0 gap-[0.5cqw]" style={{ clipPath: grow < 1 ? `inset(0 ${(1 - grow) * 100}% 0 0)` : undefined }}>
        {shown.map((t, i) => (
          <span key={t.symbol} className={i === 0 ? "bg-paper" : "border border-paper bg-panel"} style={{ width: `${t.weightPct}%` }} />
        ))}
        {rest > 0 && <span className="flex-1 border border-line" />}
      </div>

      <div className="mt-[3.4cqw]">
        {top.map((t, i) => (
          <Row
            key={t.symbol}
            first={i === 0}
            at={1200 + i * 160}
            name={
              <>
                <Ticker symbol={t.symbol} className="text-paper" /> · {KIND_LABEL[t.kind].one}
              </>
            }
          >
            <Val>{t.weightPct}%</Val>
          </Row>
        ))}
      </div>

      {d && d.payments > 0 && (
        <Fade at={2000} className="mt-[1cqw] border-t border-paper bg-ink pt-[3cqw]">
          <p className="font-display text-[7.4cqw] leading-[1.05]">
            {d.everyNDays != null ? (
              <>
                A payout every <i>{formatCount(d.everyNDays)} {plural(d.everyNDays, "day")}.</i>
              </>
            ) : (
              <>
                {capital(numberWord(d.payments))} {plural(d.payments, "payout")} <i>this year.</i>
              </>
            )}
          </p>
        </Fade>
      )}

      <Foot>
        <SlideCard summary={summary} slideId={slideId} at={2300} />
      </Foot>
    </Frame>
  );
}

/** One broad fund, and about how many companies sit inside it: one dot each. */
export function Lookthrough({ summary, slideId }: SlideProps) {
  const lt = summary.lookthrough!;
  const dots = Math.min(lt.companies, 520);
  const fill = usePhase(1200, 1700);
  return (
    <Frame label="Look-through" summary={summary} slideId={slideId}>
      <Lead>One ticker.</Lead>
      <TickerHero symbol={lt.symbol} max={26} />
      <Title at={800} plain className="mt-[4cqw] text-[8.8cqw]">
        {/* The count sits on a line of its own, so the words do not jump lines as the number grows. */}
        <span className="block whitespace-nowrap tabular-nums">
          About <CountUp value={lt.companies} at={1200} dur={1700} format={(n) => formatCount(n)} /> companies
        </span>
        <i className="block">inside it.</i>
      </Title>
      <div aria-hidden className="mt-[4cqw] grid gap-[0.55cqw]" style={{ gridTemplateColumns: "repeat(50, minmax(0, 1fr))", clipPath: fill < 1 ? `inset(0 0 ${(1 - fill) * 100}% 0)` : undefined }}>
        {Array.from({ length: dots }, (_, i) => (
          <span key={i} className={i === 0 ? "aspect-square rounded-full bg-paper" : "aspect-square rounded-full bg-paper/35"} />
        ))}
      </div>
      <Foot>
        <SlideCard summary={summary} slideId={slideId} at={2300} />
      </Foot>
    </Frame>
  );
}

/** The split by asset type, as one bar and its rows. */
export function Allocation({ summary, slideId }: SlideProps) {
  const slices = [...summary.allocation!.slices].sort((a, b) => b.weightPct - a.weightPct);
  const top = slices[0];
  const grow = usePhase(1100, 900);
  return (
    <Frame label="Allocation · right now" summary={summary} slideId={slideId}>
      <Lead>{top?.kind === "cash" ? "Mostly sitting in" : "Mostly"}</Lead>
      {top && (
        <>
          <Hero text={`${top.weightPct}%`} className="mt-[1.5cqw]">
            <CountUp value={top.weightPct} at={200} dur={1000} format={(n) => `${Math.round(n)}%`} />
          </Hero>
          <Unit>{KIND_LABEL[top.kind].many}.</Unit>
        </>
      )}
      <div aria-hidden className="mt-[7cqw] flex h-[9cqw] gap-[0.6cqw]">
        {slices.map((s, i) => (
          <span key={s.kind} className={i === 0 ? "bg-(--plate-blue)" : i === 1 ? "border border-paper bg-panel" : "border border-line"} style={{ width: `${s.weightPct * grow}%` }} />
        ))}
      </div>
      <Foot>
        {slices.slice(0, 3).map((s, i) => (
          <Row key={s.kind} first={i === 0} at={1500 + i * 160} name={capital(KIND_LABEL[s.kind].many)}>
            <Val>{s.weightPct}%</Val>
          </Row>
        ))}
        <div className="mt-[3cqw]">
          <SlideCard summary={summary} slideId={slideId} />
        </div>
      </Foot>
    </Frame>
  );
}
