"use client";

import { usePhase } from "./time";

/** A number that counts up from zero, driven by the player clock. */
export function CountUp({
  value,
  at = 0,
  dur = 1100,
  format = (n) => Math.round(n).toLocaleString("en-US"),
}: {
  value: number;
  at?: number;
  dur?: number;
  format?: (n: number) => string;
}) {
  const p = usePhase(at, dur);
  const shown = p >= 1 ? value : value * p;
  return (
    <>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden className="tabular-nums">
        {format(shown)}
      </span>
    </>
  );
}
