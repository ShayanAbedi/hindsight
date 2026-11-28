const TAPE = ["NVDA", "VOO", "SPCX", "AMD", "ANT", "TSLA", "QQQ", "AAPL", "MSFT", "SCHD"];

/** A decorative strip of tickers. Moves only when the person allows motion. */
export function TickerTape() {
  const row = TAPE.map((t, i) => (
    <span key={`${t}-${i}`} className={i % 3 === 1 ? "text-red" : "text-green"}>
      {t}
    </span>
  ));
  return (
    <div aria-hidden className="overflow-hidden border-y border-line bg-panel py-2">
      <style>{`@keyframes pr-tape{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:no-preference){.pr-tape{animation:pr-tape 28s linear infinite}}`}</style>
      <div className="pr-tape flex w-max gap-6 whitespace-nowrap px-3 font-mono text-sm font-bold">
        {row}
        {row}
      </div>
    </div>
  );
}
