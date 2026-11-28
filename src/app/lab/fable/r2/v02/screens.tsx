import type { CSSProperties, ReactNode } from "react";
import { fitName, type Content } from "./content";
import { serif } from "./fonts";

/**
 * r2 v02 Hang Line. Nothing is framed and there is no grid: one hairline runs
 * edge to edge at the same height on every screen, the words hang above and
 * below it, and a single red dot marks the point each screen is about. On most
 * screens the line is the year, January at the left margin, December at the right.
 */
const C = {
  wall: "#F8F6F1",
  ink: "#1A1917",
  grey: "#68655F",
  faint: "#D6D2C8",
  red: "#D0331F",
} as const;

const S = serif.className;

const MARGIN = 30;
const SPAN = 390 - MARGIN * 2;
/** Where the line hangs, from the top of a phone screen. */
const LINE = 360;

const caps: CSSProperties = { fontSize: 10.5, lineHeight: 1.2, letterSpacing: "0.13em", textTransform: "uppercase", fontWeight: 500, margin: 0, color: C.grey };
const light: CSSProperties = { fontWeight: 300, letterSpacing: "-0.02em", margin: 0 };

/** Horizontal position of a day of the year on the line. */
const at = (c: Content, ordinal: number) => MARGIN + ((ordinal + 0.5) / c.calendar.daysInYear) * SPAN;

function Dot({ left, size = 11 }: { left: number; size?: number }) {
  return <i aria-hidden style={{ position: "absolute", left: left - size / 2, top: -size / 2 + 0.5, width: size, height: size, borderRadius: size / 2, background: C.red }} />;
}

/** The hang line as the year: optional trade-day ticks above, month ticks and names below, and the dot. */
function YearLine({ c, days, dot, months = true }: { c: Content; days?: boolean; dot?: number; months?: boolean }) {
  return (
    <div aria-hidden style={{ position: "relative", height: 1, background: C.ink, flex: "none", width: 390 }}>
      {days &&
        c.calendar.months.flatMap((m) =>
          m.days.map((n, d) =>
            n ? <i key={`${m.index}-${d}`} style={{ position: "absolute", left: at(c, m.start + d) - 0.5, bottom: 1, width: 1, height: 5 + 4 * Math.min(n, 5), background: C.ink }} /> : null,
          ),
        )}
      {months &&
        c.calendar.months.map((m) => (
          <div key={m.index} style={{ position: "absolute", left: MARGIN + (m.start / c.calendar.daysInYear) * SPAN, top: 1, display: "flex", flexDirection: "column" }}>
            <i style={{ width: 1, height: 5, background: C.ink }} />
            <span className={S} style={{ ...caps, fontSize: 8.5, letterSpacing: "0.02em", marginTop: 3, color: m.busiest && days ? C.ink : C.grey }}>{m.short}</span>
          </div>
        ))}
      {months && <i style={{ position: "absolute", left: MARGIN + SPAN, top: 1, width: 1, height: 5, background: C.ink }} />}
      {dot !== undefined && <Dot left={dot} />}
    </div>
  );
}

/**
 * The wall. `above` hangs over the line with its foot a fixed distance from
 * it; `below` hangs under it. Flex only, so the share card uses the same wall.
 */
function Wall({ above, line, below, height = 844, lineAt = LINE, chrome }: { above: ReactNode; line: ReactNode; below: ReactNode; height?: number; lineAt?: number; chrome?: ReactNode }) {
  return (
    <div className={S} style={{ width: 390, height, background: C.wall, color: C.ink, fontVariantNumeric: "lining-nums", display: "flex", flexDirection: "column" }}>
      <div style={{ height: lineAt, flex: "none", display: "flex", flexDirection: "column" }}>
        {chrome}
        <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: `${chrome ? 18 : 28}px ${MARGIN}px 14px`, minHeight: 0 }}>{above}</div>
      </div>
      {line}
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: `30px ${MARGIN}px 28px`, minHeight: 0 }}>{below}</div>
    </div>
  );
}

/** Story chrome, receded: one-pixel segments, a small count and a text pause. */
function Chrome({ at: here, total }: { at: number; total: number }) {
  return (
    <div style={{ padding: `15px ${MARGIN}px 0` }}>
      <div style={{ display: "flex", gap: 4 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 1, background: i < here ? C.ink : C.faint, position: "relative" }}>
            {i === here && <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "58%", background: C.red }} />}
          </span>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
        <p style={{ fontSize: 13, lineHeight: 1, fontStyle: "italic", margin: 0, color: C.grey }}>
          {here + 1} of {total}
        </p>
        <p role="img" aria-label="Pause" style={{ fontSize: 13, lineHeight: 1, fontStyle: "italic", margin: 0, color: C.grey, display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ display: "flex", gap: 3 }}>
            <i style={{ width: 1, height: 9, background: C.ink }} />
            <i style={{ width: 1, height: 9, background: C.ink }} />
          </span>
          Pause
        </p>
      </div>
    </div>
  );
}

function Trio({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div style={{ display: "flex", borderTop: `1px solid ${C.ink}`, paddingTop: 12 }}>
      {items.map((it) => (
        <div key={it.label} style={{ flex: 1, minWidth: 0 }}>
          <p style={{ ...light, fontSize: 36, lineHeight: 1 }}>{it.value}</p>
          <p style={{ ...caps, marginTop: 7 }}>{it.label}</p>
        </div>
      ))}
    </div>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Wall
      above={
        <>
          <p style={{ ...caps, color: C.ink }}>{c.app}</p>
          <h1 style={{ ...light, fontSize: 66, lineHeight: 0.98, marginTop: "auto", paddingBottom: 18 }}>
            {c.landing.lead}
            <br />
            <i>{c.landing.tail}</i>
          </h1>
        </>
      }
      line={<YearLine c={c} dot={MARGIN} />}
      below={
        <>
          <p style={{ fontSize: 20, lineHeight: 1.36, margin: "8px 0 0", maxWidth: 300 }}>{c.landing.support}</p>
          <div style={{ marginTop: "auto" }}>
            <div style={{ background: C.ink, color: C.wall, padding: "19px 20px", fontSize: 18.5, fontWeight: 500, lineHeight: 1, display: "flex", justifyContent: "space-between" }}>
              <span>{c.landing.cta}</span>
              <span aria-hidden>→</span>
            </div>
            <p style={{ fontSize: 15, lineHeight: 1.4, fontStyle: "italic", color: C.grey, margin: "13px 0 0" }}>{c.landing.trust}</p>
          </div>
        </>
      }
    />
  );
}

export function TradeCount({ c }: { c: Content }) {
  const split = MARGIN + (c.trades.buyPct / 100) * SPAN;
  return (
    <Wall
      chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}
      above={
        <>
          <p style={caps}>Trades · your {c.year}</p>
          <p style={{ fontSize: 22, lineHeight: 1, fontStyle: "italic", margin: "auto 0 0" }}>You made</p>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 16 }}>
            <p style={{ ...light, fontSize: 146, lineHeight: 0.8, marginLeft: -5, letterSpacing: "-0.045em" }}>{c.trades.total}</p>
            <p style={{ fontSize: 31, lineHeight: 1, fontStyle: "italic", margin: 0 }}>{c.trades.unit}.</p>
          </div>
        </>
      }
      line={
        <div aria-hidden style={{ position: "relative", height: 1, background: C.ink, flex: "none", width: 390 }}>
          <i style={{ position: "absolute", left: MARGIN, top: -1, width: split - MARGIN, height: 3, background: C.ink }} />
          <i style={{ position: "absolute", left: MARGIN, top: -5, width: 1, height: 11, background: C.ink }} />
          <i style={{ position: "absolute", left: MARGIN + SPAN, top: -5, width: 1, height: 11, background: C.ink }} />
          <Dot left={split} />
        </div>
      }
      below={
        <>
          <div style={{ display: "flex", marginTop: -6 }}>
            <div style={{ width: split - MARGIN, flex: "none" }}>
              <p style={{ ...light, fontSize: 64, lineHeight: 1 }}>{c.trades.buys}</p>
              <p style={{ ...caps, marginTop: 6 }}>Buys · {c.trades.buyPct}%</p>
            </div>
            <div style={{ paddingLeft: 10 }}>
              <p style={{ ...light, fontSize: 64, lineHeight: 1 }}>{c.trades.sells}</p>
              <p style={{ ...caps, marginTop: 6 }}>Sells · {100 - c.trades.buyPct}%</p>
            </div>
          </div>
          <p style={{ fontSize: 17, lineHeight: 1.4, fontStyle: "italic", color: C.grey, margin: "22px 0 0", maxWidth: 280 }}>
            The line is every trade in order: the heavy part bought, the rest sold.
          </p>
          <div style={{ marginTop: "auto" }}>
            <Trio items={[{ label: "Tickers traded", value: c.trades.tickers }]} />
          </div>
        </>
      }
    />
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  const day = 8.7;
  return (
    <Wall
      chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}
      above={
        <>
          <p style={caps}>Trade days · your {c.year}</p>
          <h2 style={{ ...light, fontSize: 52, lineHeight: 0.98, marginTop: "auto", paddingBottom: 22 }}>
            You traded on {calendar.tradingDays} <i>days.</i>
          </h2>
        </>
      }
      line={<YearLine c={c} days dot={at(c, calendar.busiestDay.ordinal)} />}
      below={
        <>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 4 }}>
            {calendar.months.map((m) => (
              <div key={m.index} style={{ display: "flex", alignItems: "flex-end", height: 21 }}>
                <p style={{ ...caps, fontSize: 9.5, width: 34, color: m.busiest ? C.ink : C.grey, fontWeight: m.busiest ? 700 : 500, lineHeight: 1 }}>{m.short}</p>
                <div style={{ position: "relative", height: 1, width: 31 * day, background: C.faint, marginBottom: 3 }}>
                  <i style={{ position: "absolute", left: 0, top: 0, width: m.days.length * day, height: 1, background: C.ink }} />
                  {m.days.map((n, d) => {
                    const peak = m.index === calendar.busiestDay.month && d + 1 === calendar.busiestDay.day;
                    if (peak) return <i key={d} style={{ position: "absolute", left: d * day + day / 2 - 3.5, top: -3, width: 7, height: 7, borderRadius: 4, background: C.red }} />;
                    return n ? <i key={d} style={{ position: "absolute", left: d * day + day / 2 - 0.75, bottom: 1, width: 1.5, height: 4 + 3 * Math.min(n, 4), background: C.ink }} /> : null;
                  })}
                </div>
                <p style={{ fontSize: 13, lineHeight: 1, margin: 0, marginLeft: "auto", color: m.busiest ? C.ink : C.grey, fontWeight: m.busiest ? 700 : 400 }}>{m.trades}</p>
              </div>
            ))}
          </div>
          <div style={{ marginTop: "auto", display: "flex", borderTop: `1px solid ${C.ink}`, paddingTop: 11 }}>
            <div style={{ flex: 1 }}>
              <p style={caps}>Busiest month</p>
              <p style={{ ...light, fontSize: 34, lineHeight: 1.05, marginTop: 5 }}>{calendar.busiestMonth.name}</p>
              <p style={{ fontSize: 15, fontStyle: "italic", color: C.grey, margin: "2px 0 0" }}>{calendar.busiestMonth.trades} trades</p>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ ...caps, display: "flex", alignItems: "center", gap: 6 }}>
                <i style={{ width: 7, height: 7, borderRadius: 4, background: C.red }} />
                Busiest day
              </p>
              <p style={{ ...light, fontSize: 34, lineHeight: 1.05, marginTop: 5 }}>{calendar.busiestDay.label}</p>
              <p style={{ fontSize: 15, fontStyle: "italic", color: C.grey, margin: "2px 0 0" }}>{calendar.busiestDay.trades} trades</p>
            </div>
          </div>
        </>
      }
    />
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  return (
    <Wall
      chrome={<Chrome at={c.story.nov5} total={c.story.total} />}
      above={
        <>
          <p style={caps}>
            {nov5.date} · {nov5.title}
          </p>
          <p style={{ fontSize: 22, lineHeight: 1, fontStyle: "italic", margin: "auto 0 0" }}>On {nov5.date}, you made</p>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 16 }}>
            <p style={{ ...light, fontSize: 146, lineHeight: 0.8, marginLeft: -3 }}>{nov5.count}</p>
            <p style={{ fontSize: 46, lineHeight: 1, fontStyle: "italic", margin: 0 }}>{nov5.verb}.</p>
          </div>
        </>
      }
      line={<YearLine c={c} dot={at(c, nov5.ordinal)} />}
      below={
        <>
          <p style={{ ...caps, fontSize: 14, letterSpacing: "0.16em", color: C.ink, marginTop: 10 }}>{nov5.tickers.join("  ·  ")}</p>
          <p style={{ fontSize: 20, lineHeight: 1.36, margin: "16px 0 0" }}>{nov5.fact}</p>
          <div style={{ marginTop: "auto", borderTop: `1px solid ${C.ink}`, paddingTop: 12 }}>
            <p style={caps}>From your quiz</p>
            <p style={{ fontSize: 18, lineHeight: 1.3, fontStyle: "italic", color: C.grey, margin: "8px 0 0" }}>{nov5.said}</p>
            <p style={{ ...light, fontSize: 31, lineHeight: 1.08, fontWeight: 400, marginTop: 2 }}>{nov5.did}</p>
          </div>
        </>
      }
    />
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Wall
      chrome={<Chrome at={c.story.finale} total={c.story.total} />}
      above={
        <>
          <p style={caps}>Your archetype · your {c.year}</p>
          <h2 style={{ ...light, fontSize: fitName(finale.archetype, SPAN, 82, 0.6), lineHeight: 0.96, fontWeight: 400, marginTop: "auto", paddingBottom: 24 }}>{finale.archetype}</h2>
        </>
      }
      line={<YearLine c={c} days dot={MARGIN + SPAN} />}
      below={
        <>
          <p style={{ fontSize: 21, lineHeight: 1.36, fontStyle: "italic", margin: "8px 0 0" }}>{finale.roast}</p>
          <div style={{ marginTop: "auto" }}>
            <Trio items={finale.stats} />
          </div>
        </>
      }
    />
  );
}

/** Share card: the same wall, with flex layout, solid fills and absolutely placed marks only. */
export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Wall
      height={693}
      lineAt={292}
      above={
        <>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <p style={{ ...caps, color: C.ink }}>{c.app}</p>
            <p style={caps}>My {c.year}</p>
          </div>
          <h2 style={{ ...light, fontSize: fitName(card.archetype, SPAN, 74, 0.6), lineHeight: 0.96, fontWeight: 400, marginTop: "auto", paddingBottom: 24 }}>{card.archetype}</h2>
        </>
      }
      line={<YearLine c={c} days dot={MARGIN + SPAN} />}
      below={
        <>
          <p style={{ fontSize: 17.5, lineHeight: 1.36, fontStyle: "italic", margin: "6px 0 0" }}>{card.roast}</p>
          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", borderTop: `1px solid ${C.ink}`, paddingTop: 11 }}>
              <div style={{ width: 74, flex: "none" }}>
                <p style={{ ...light, fontSize: 32, lineHeight: 1 }}>{card.trades}</p>
                <p style={{ ...caps, marginTop: 6 }}>Trades</p>
              </div>
              <div style={{ flexGrow: 1 }}>
                <p style={{ ...caps, fontSize: 12.5, letterSpacing: "0.07em", color: C.ink, lineHeight: "32px", whiteSpace: "nowrap" }}>{card.tickers.join(" · ")}</p>
                <p style={{ ...caps, marginTop: 6 }}>Top three</p>
              </div>
              <div style={{ flex: "none" }}>
                <p style={{ ...light, fontSize: 32, lineHeight: 1 }}>{card.busiestMonth}</p>
                <p style={{ ...caps, marginTop: 6 }}>Busiest month</p>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 16 }}>
              <p style={{ fontSize: 14, fontStyle: "italic", color: C.grey, margin: 0 }}>Make yours</p>
              <p style={{ fontSize: 15, fontWeight: 500, margin: 0 }}>{card.address}</p>
            </div>
          </div>
        </>
      }
    />
  );
}
