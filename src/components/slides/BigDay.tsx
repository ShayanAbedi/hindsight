"use client";

import type { BigDaySection } from "@/lib/contracts";
import { MOMENTS } from "@/lib/moments";
import type { SlideProps } from "./types";
import { bigDayVerb, formatCount, momentText, receipt } from "./format";
import { Big, Body, CountUp, Headline, Receipt, Reveal, SlideFrame, Ticker } from "./primitives";

/**
 * Nov 5 and Nov 23: what the person did that day. Doing nothing is a result,
 * never a reason to skip. Market facts print only from verified rows.
 */
function BigDay({ day, which, accent }: { day: BigDaySection; which: "nov5" | "nov23"; accent: SlideProps["accent"] }) {
  const moment = momentText(MOMENTS[which === "nov5" ? "nov5-selloff" : "nov23-rebound"]);
  const count = day.action === "bought" ? day.buys : day.action === "sold" ? day.sells : day.buys + day.sells;
  const nothing = day.action === "nothing";
  const quiz = day.quiz ? receipt(day.quiz, day) : null;

  return (
    <SlideFrame
      accent={accent}
      eyebrow={moment.title ? `${moment.date} · ${moment.title}` : `${moment.date}, 2026`}
      footer={quiz && <Receipt {...quiz} at={2300} />}
    >
      <Headline at={0}>On {moment.date}, you made</Headline>
      <Big text={formatCount(count)} max={nothing ? 62 : 54} className="mt-[1cqw]">
        {nothing ? "0" : <CountUp value={count} at={250} dur={1100} />}
      </Big>
      <Reveal at={700} className="font-display text-[13cqw] leading-none font-black tracking-[-0.04em]">
        {nothing ? "trades." : `${bigDayVerb(day)}.`}
      </Reveal>

      {nothing ? (
        <Body at={1300} className="mt-[5cqw] max-w-[80cqw] text-[5.2cqw]">
          {which === "nov5"
            ? "No panic, no heroics. Doing nothing was the move."
            : "No chasing, no fear of missing out. Sitting still counts."}
        </Body>
      ) : (
        <>
          {day.action === "both" && (
            <Body at={1100} className="mt-[3cqw]">
              {formatCount(day.buys)} {day.buys === 1 ? "buy" : "buys"}, {formatCount(day.sells)} {day.sells === 1 ? "sell" : "sells"}.
            </Body>
          )}
          {day.tickers.length > 0 && (
            <div className="mt-[5cqw] flex flex-wrap gap-[2.4cqw]">
              {day.tickers.map((symbol, i) => (
                <Reveal key={symbol} at={1200 + i * 180} className="border border-(--accent) px-[3cqw] py-[1.4cqw] text-[5.4cqw] text-(--accent)">
                  <Ticker symbol={symbol} />
                </Reveal>
              ))}
            </div>
          )}
        </>
      )}

      {moment.fact && (
        <Reveal at={1900} as="p" className="mt-[5cqw] font-mono text-[3.2cqw] leading-[1.4] text-muted">
          {moment.fact}
        </Reveal>
      )}
    </SlideFrame>
  );
}

export function Nov5({ summary, accent }: SlideProps) {
  return <BigDay day={summary.nov5!} which="nov5" accent={accent} />;
}

export function Nov23({ summary, accent }: SlideProps) {
  return <BigDay day={summary.nov23!} which="nov23" accent={accent} />;
}
