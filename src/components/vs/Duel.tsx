import type { Versus, VersusLine, VersusSide } from "@/lib/share/versus";

/**
 * Two Trader Cards side by side: one row per score, each side's bar growing
 * out from the middle, the line's winner in the look's blue.
 */

function Half({ line, side }: { line: VersusLine; side: VersusSide }) {
  const score = side === "a" ? line.a : line.b;
  const note = side === "a" ? line.aNote : line.bNote;
  const won = line.winner === side;
  const left = side === "a";
  return (
    <div className={`min-w-0 ${left ? "text-left" : "text-right"}`}>
      <p className={`flex items-baseline gap-1.5 ${left ? "" : "flex-row-reverse"}`}>
        <span className={`font-display text-[2.1rem] leading-none tabular-nums ${won ? "text-(--plate-blue)" : ""}`}>{score}</span>
        {won && <span aria-hidden className="inline-block size-2 shrink-0 self-center bg-(--plate-blue)" />}
        <span className="sr-only">{won ? " takes the line" : ""}</span>
      </p>
      <div className={`mt-1.5 flex h-2 border border-line bg-panel ${left ? "" : "justify-end"}`} aria-hidden>
        <div className={won ? "h-full bg-(--plate-blue)" : "h-full bg-paper"} style={{ width: `${score}%` }} />
      </div>
      <p className="mt-1.5 text-[0.78rem] leading-[1.3] text-muted text-pretty">{note}</p>
    </div>
  );
}

export function Duel({ vs, aLabel, bLabel }: { vs: Versus; aLabel: string; bLabel: string }) {
  return (
    <div role="table" aria-label={`${aLabel} against ${bLabel}, score by score`} className="border-t border-paper">
      {vs.lines.map((line) => (
        <div key={line.id} role="row" className="border-b border-line bg-ink py-3.5">
          <p role="rowheader" className="flex items-center justify-between font-mono text-[0.66rem] tracking-[0.09em] uppercase">
            <span>{line.name}</span>
            <span className="min-w-0 truncate pl-3 text-muted">{line.winner === "draw" ? "Level" : line.winner === "a" ? aLabel : bLabel}</span>
          </p>
          <div className="mt-2 grid grid-cols-2 gap-x-5">
            <div role="cell">
              <Half line={line} side="a" />
            </div>
            <div role="cell">
              <Half line={line} side="b" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
