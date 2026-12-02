"use client";

import { SCORE_IDS, SCORE_NAMES, type RecapRank, type RecapSummary, type ScoreId, type SlideId, type TraderCard } from "@/lib/contracts";
import { cardStates, linesFilledBy, recapNumber, type LineState } from "./card";
import { usePhase } from "@/components/slides/time";

/**
 * The Trader Card: six ruled lines, each a name, a bar and a score. It is the
 * thing the recap builds. A line not yet filled shows blank; the line a slide
 * is filling carries the look's one blue mark; the header carries the recap
 * number when the recap has one.
 *
 * The card is its own size container, so its type and rules scale with its
 * width wherever it is hung: on a slide, on the landing page, in a lab frame.
 */

export interface TraderCardViewProps {
  /** Null draws the blank card: six named lines and nothing else. */
  card: TraderCard | null;
  year: number;
  rank?: RecapRank | null;
  /** Per-line state; lines left out are filled. */
  states?: Partial<Record<ScoreId, LineState>>;
  /** 0 to 1: how far the filling lines have come. Slides pass the slide clock's phase. */
  fill?: number;
  /** Lines drawn with the blue mark. */
  marked?: ScoreId[];
  /** Print each line's fact under its name. */
  notes?: boolean;
  /** Tighter rows, for slides that have other things to show. */
  compact?: boolean;
  className?: string;
}

export function TraderCardView({ card, year, rank, states, fill = 1, marked = [], notes = false, compact = false, className }: TraderCardViewProps) {
  const row = compact ? 6.5 : notes ? 10.6 : 8.2;
  return (
    <div className={`border border-paper bg-panel text-paper ${className ?? ""}`} style={{ containerType: "inline-size" }} role="group" aria-label="Trader Card">
      <div className="flex items-baseline justify-between border-b border-paper font-mono tracking-[0.09em] uppercase" style={{ padding: "2.2cqw 3.2cqw 2cqw", fontSize: "2.9cqw", lineHeight: 1.2 }}>
        <span>Trader Card</span>
        <span className="text-muted">
          {rank ? `${recapNumber(rank)} · ` : ""}
          {year}
        </span>
      </div>
      {SCORE_IDS.map((id, i) => {
        const line = card?.lines.find((l) => l.id === id) ?? null;
        const state: LineState = !line ? "blank" : (states?.[id] ?? "filled");
        const p = state === "filled" ? 1 : state === "filling" ? fill : 0;
        const blue = marked.includes(id) && state !== "blank";
        const score = line ? Math.round(line.score * p) : 0;
        return (
          <div key={id} className={i ? "border-t border-line" : undefined} style={{ display: "grid", gridTemplateColumns: "25cqw 1fr 12cqw", alignItems: "center", columnGap: "2.6cqw", minHeight: `${row}cqw`, padding: "0 3.2cqw" }}>
            <div className="min-w-0">
              <p className="font-mono tracking-[0.09em] uppercase" style={{ fontSize: "2.9cqw", lineHeight: 1.2 }}>
                {SCORE_NAMES[id]}
              </p>
              {notes && line && state !== "blank" && (
                <p className="truncate text-muted" style={{ fontSize: "2.75cqw", lineHeight: 1.25, marginTop: "0.5cqw", opacity: p }}>
                  {line.note}
                </p>
              )}
            </div>
            <div className="border border-line bg-ink" style={{ height: "1.9cqw" }} aria-hidden>
              <div className={blue ? "h-full bg-(--plate-blue)" : "h-full bg-paper"} style={{ width: `${line ? line.score * p : 0}%` }} />
            </div>
            <p className="text-right font-display tabular-nums" style={{ fontSize: compact ? "5.6cqw" : "6.8cqw", lineHeight: 1 }}>
              {state === "blank" ? <span className="text-muted">–</span> : score}
              <span className="sr-only">{state === "blank" ? " not filled yet" : ` out of 99`}</span>
            </p>
          </div>
        );
      })}
    </div>
  );
}

/**
 * What a slide adds to the card: the one line it fills, large, its score
 * counting up on the slide clock with the look's blue bar under it. The whole
 * card is shown once, on the finale; the six squares beside each slide's label
 * count the lines filled so far. Renders nothing for a summary without a card
 * and on a slide that fills no line.
 */
export function SlideCard({ summary, slideId, at = 1500 }: { summary: RecapSummary; slideId: SlideId; at?: number; compact?: boolean }) {
  const p = usePhase(at, 1300);
  const shown = usePhase(at, 400);
  if (!summary.card) return null;
  const filling = linesFilledBy(summary, slideId);
  if (filling.length === 0) return null;
  const single = filling.length === 1;
  return (
    <div className="flex flex-col gap-[3cqw]" style={{ opacity: shown }} role="group" aria-label="Added to your Trader Card">
      {filling.map((line) => (
        <div key={line.id} className="border-t border-paper bg-ink pt-[2.4cqw]">
          <div className="flex items-end justify-between gap-[3cqw]">
            <p className="flex items-center gap-[2cqw] pb-[0.6cqw] font-mono text-[3.2cqw] leading-none tracking-[0.09em] uppercase">
              <span aria-hidden className="inline-block size-[2.6cqw] shrink-0 bg-(--plate-blue)" />
              <span>
                <span className="text-muted">Trader Card · </span>
                {SCORE_NAMES[line.id]}
              </span>
            </p>
            <p className="font-display leading-[0.8] tabular-nums" style={{ fontSize: single ? "13cqw" : "9.5cqw" }}>
              {Math.round(line.score * p)}
              <span className="sr-only"> out of 99</span>
            </p>
          </div>
          <div className="mt-[2.2cqw] h-[2.4cqw] border border-line bg-panel" aria-hidden>
            <div className="h-full bg-(--plate-blue)" style={{ width: `${line.score * p}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Six small squares beside a slide's label: how many of the card's lines are filled so far. */
export function CardProgress({ summary, slideId }: { summary: RecapSummary; slideId: SlideId }) {
  if (!summary.card) return null;
  const states = cardStates(summary, slideId);
  const filled = SCORE_IDS.filter((id) => states[id] !== "blank").length;
  return (
    <p className="flex items-center gap-[0.9cqw]" role="img" aria-label={`Trader Card: ${filled} of 6 lines filled`}>
      {SCORE_IDS.map((id) => (
        <span key={id} className={states[id] === "blank" ? "size-[1.7cqw] border border-line" : "size-[1.7cqw] bg-paper"} />
      ))}
    </p>
  );
}
