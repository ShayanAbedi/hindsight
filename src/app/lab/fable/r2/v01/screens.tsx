import type { CSSProperties, ReactNode } from "react";
import { fitName, type Content } from "./content";
import { display, mono, text } from "./fonts";

/**
 * r2 v01 Plate Index. The two picks combined: the gallery's data-drawn plate
 * and serif titles, hung on the index's six-column hairline grid, with every
 * fact a numbered catalogue entry and one blue square marking what matters.
 */
const C = {
  paper: "#F5F4F0",
  plate: "#FBFAF7",
  ink: "#161616",
  grey: "#66645F",
  hair: "#D8D5CD",
  grid: "rgba(22,22,22,0.065)",
  blue: "#1F3BDB",
} as const;

const D = display.className;
const T = text.className;
const M = mono.className;

const MARGIN = 28;
const COL = (390 - MARGIN * 2) / 6;

const label: CSSProperties = { fontSize: 10.5, lineHeight: 1.2, letterSpacing: "0.09em", textTransform: "uppercase", margin: 0, color: C.grey };
const body: CSSProperties = { fontSize: 16.5, lineHeight: 1.42, letterSpacing: "-0.005em", margin: 0 };

const two = (n: number) => String(n).padStart(2, "0");

/** The one mark: a small blue square. */
function Mark({ size = 12, style }: { size?: number; style?: CSSProperties }) {
  return <span aria-hidden style={{ display: "flex", width: size, height: size, background: C.blue, flex: "none", ...style }} />;
}

/** The six-column hairline grid, drawn from absolutely placed lines so the share-image renderer can draw it too. */
function Grid({ height }: { height: number }) {
  return (
    <div aria-hidden style={{ position: "absolute", left: 0, top: 0, width: 390, height, display: "flex" }}>
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} style={{ position: "absolute", left: MARGIN + i * COL, top: 0, width: 1, height, background: C.grid }} />
      ))}
    </div>
  );
}

function Screen({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div className={T} style={{ width: 390, height, background: C.paper, color: C.ink, display: "flex", flexDirection: "column", position: "relative" }}>
      <Grid height={height} />
      {chrome}
      <div style={{ padding: chrome ? `20px ${MARGIN}px 26px` : `26px ${MARGIN}px 26px`, flexGrow: 1, display: "flex", flexDirection: "column", minHeight: 0, position: "relative" }}>{children}</div>
    </div>
  );
}

/** Story chrome: hairline segments, the entry number, and a boxed pause key. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ padding: `16px ${MARGIN}px 0`, position: "relative" }}>
      <div style={{ display: "flex", gap: 3 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 2, background: i < at ? C.ink : C.hair, position: "relative" }}>
            {i === at && <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "58%", background: C.blue }} />}
          </span>
        ))}
      </div>
      <div className={M} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 11 }}>
        <p style={{ ...label, color: C.ink, fontSize: 11 }}>
          No. {two(at + 1)} <span style={{ color: C.grey }}>/ {two(total)}</span>
        </p>
        <p role="img" aria-label="Pause" style={{ ...label, color: C.ink, border: `1px solid ${C.ink}`, padding: "4px 7px", display: "flex", alignItems: "center", gap: 7, background: C.paper }}>
          Pause
          <span style={{ display: "flex", gap: 2.5 }}>
            <i style={{ width: 2, height: 8, background: C.ink }} />
            <i style={{ width: 2, height: 8, background: C.ink }} />
          </span>
        </p>
      </div>
    </div>
  );
}

/** A flat plate: a hairline rectangle on the grid that holds the figure drawn from the data. */
function Plate({ height, caption, children, pad = 12 }: { height: number; caption?: string; children: ReactNode; pad?: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ height, border: `1px solid ${C.ink}`, background: C.plate, padding: pad, display: "flex", flexDirection: "column", boxSizing: "border-box" }}>{children}</div>
      {caption && (
        <p className={M} style={{ ...label, fontSize: 10, marginTop: 7 }}>
          {caption}
        </p>
      )}
    </div>
  );
}

/** A catalogue row: label in the first columns, value flush right, a hairline above. */
function Row({ name, children, mark, first }: { name: string; children: ReactNode; mark?: boolean; first?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, borderTop: `1px solid ${first ? C.ink : C.hair}`, padding: "9px 0 10px", background: C.paper }}>
      <p className={M} style={{ ...label, display: "flex", alignItems: "center", gap: 7 }}>
        {mark && <Mark size={8} />}
        {name}
      </p>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, textAlign: "right" }}>{children}</div>
    </div>
  );
}

const value: CSSProperties = { fontSize: 30, lineHeight: 1, margin: 0 };
const aside: CSSProperties = { fontSize: 13, lineHeight: 1, margin: 0, color: C.grey };

export function Landing({ c }: { c: Content }) {
  return (
    <Screen>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: `1px solid ${C.ink}`, paddingBottom: 10, marginTop: 10 }}>
        <p style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em", margin: 0 }}>{c.app}</p>
        <p className={M} style={{ ...label, fontSize: 11 }}>{c.year}</p>
      </div>

      <p className={M} style={{ ...label, marginTop: 48 }}>No. 00 · Your year in the market</p>
      <h1 className={D} style={{ fontSize: 84, lineHeight: 0.92, fontWeight: 400, letterSpacing: "-0.015em", margin: "14px 0 0" }}>
        {c.landing.lead}
        <br />
        <i>{c.landing.tail}</i>
        <Mark size={13} style={{ display: "inline-flex", marginLeft: 8 }} />
      </h1>
      <p style={{ ...body, fontSize: 17.5, marginTop: 22, maxWidth: COL * 5 }}>{c.landing.support}</p>

      <div style={{ marginTop: 44 }}>
        {[
          [c.story.tradeCount, "The count"],
          [c.story.yearPicture, "The calendar"],
          [c.story.nov5, "Nov 5"],
          [c.story.finale, "Your archetype"],
        ].map(([n, what], i) => (
          <div key={String(what)} style={{ display: "flex", alignItems: "baseline", borderTop: `1px solid ${i ? C.hair : C.ink}`, padding: "8px 0 9px", background: C.paper }}>
            <p className={M} style={{ ...label, width: COL }}>{two(Number(n) + 1)}</p>
            <p className={D} style={{ fontSize: 21, lineHeight: 1, fontStyle: "italic", margin: 0 }}>{what}</p>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "auto" }}>
        <div style={{ background: C.ink, color: C.paper, padding: "19px 18px", fontSize: 16.5, fontWeight: 600, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <p className={M} style={{ fontSize: 11.5, lineHeight: 1.5, color: C.grey, margin: "12px 0 0", background: C.paper }}>{c.landing.trust}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: { c: Content }) {
  const { raw } = c.trades;
  return (
    <Screen chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <p className={M} style={label}>Trades · your {c.year}</p>
      <p style={{ ...body, fontSize: 18, marginTop: 20 }}>You made</p>
      <div style={{ display: "flex", alignItems: "flex-start", marginTop: 4 }}>
        <p className={D} style={{ fontSize: 176, lineHeight: 0.8, letterSpacing: "-0.03em", margin: "0 0 0 -5px" }}>{c.trades.total}</p>
        <Mark size={15} style={{ marginTop: 10, marginLeft: 8 }} />
      </div>
      <p className={D} style={{ fontSize: 46, lineHeight: 1, fontStyle: "italic", margin: "4px 0 0" }}>{c.trades.unit}.</p>

      <div style={{ marginTop: 20 }}>
        <Plate height={226} caption={`Pl. ${two(c.story.tradeCount + 1)} · filled bought, open sold`} pad={13}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6.5, width: 15 * 20.5, alignContent: "flex-start" }}>
            {Array.from({ length: raw.trades }, (_, i) => (
              <i key={i} style={{ width: 14, height: 14, boxSizing: "border-box", background: i < raw.buys ? C.ink : "transparent", border: `1px solid ${C.ink}` }} />
            ))}
          </div>
        </Plate>
      </div>

      <div style={{ marginTop: "auto" }}>
        <Row name="Buys" first>
          <p style={aside}>{c.trades.buyPct}%</p>
          <p className={D} style={value}>{c.trades.buys}</p>
        </Row>
        <Row name="Sells">
          <p style={aside}>{100 - c.trades.buyPct}%</p>
          <p className={D} style={value}>{c.trades.sells}</p>
        </Row>
        <Row name="Tickers traded">
          <p className={D} style={value}>{c.trades.tickers}</p>
        </Row>
      </div>
    </Screen>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  const cell = 10.4;
  return (
    <Screen chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <p className={M} style={label}>Trade days · your {c.year}</p>
      <h2 className={D} style={{ fontSize: 46, lineHeight: 0.98, fontWeight: 400, letterSpacing: "-0.01em", margin: "12px 0 0" }}>
        You traded on {calendar.tradingDays} <i>days.</i>
      </h2>

      <div style={{ marginTop: 18 }}>
        <Plate height={398} pad={13}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", rowGap: 11, flexGrow: 1, alignContent: "space-between" }}>
            {calendar.months.map((m) => (
              <div key={m.index} style={{ width: 7 * cell + 6 * 2 }}>
                <p className={M} style={{ ...label, fontSize: 9.5, color: m.busiest ? C.ink : C.grey, fontWeight: m.busiest ? 500 : 400, display: "flex", justifyContent: "space-between", borderBottom: m.busiest ? `1px solid ${C.ink}` : "1px solid transparent", paddingBottom: 3 }}>
                  <span>{m.short}</span>
                  <span>{m.trades}</span>
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 2, marginTop: 4 }}>
                  {Array.from({ length: m.lead }, (_, i) => (
                    <i key={`l${i}`} style={{ width: cell, height: cell }} />
                  ))}
                  {m.days.map((n, d) => {
                    const peak = m.index === calendar.busiestDay.month && d + 1 === calendar.busiestDay.day;
                    return <i key={d} style={{ width: cell, height: cell, boxSizing: "border-box", background: peak ? C.blue : n ? C.ink : "transparent", border: `1px solid ${peak ? C.blue : n ? C.ink : C.hair}` }} />;
                  })}
                </div>
              </div>
            ))}
          </div>
        </Plate>
      </div>

      <div style={{ marginTop: "auto" }}>
        <Row name="Busiest month" first>
          <p style={aside}>{calendar.busiestMonth.trades} trades</p>
          <p className={D} style={value}>{calendar.busiestMonth.name}</p>
        </Row>
        <Row name="Busiest day" mark>
          <p style={aside}>{calendar.busiestDay.trades} trades</p>
          <p className={D} style={value}>{calendar.busiestDay.label}</p>
        </Row>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5, calendar } = c;
  const month = calendar.months[10];
  const cell = 21;
  return (
    <Screen chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <p className={M} style={label}>
        {nov5.date} · {nov5.title}
      </p>
      <p style={{ ...body, fontSize: 18, marginTop: 20 }}>On {nov5.date}, you made</p>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: 4 }}>
        <div style={{ display: "flex", alignItems: "flex-start" }}>
          <p className={D} style={{ fontSize: 204, lineHeight: 0.8, margin: "0 0 0 -4px" }}>{nov5.count}</p>
          <Mark size={15} style={{ marginTop: 10, marginLeft: 6 }} />
        </div>
        <p className={D} style={{ fontSize: 56, lineHeight: 1, fontStyle: "italic", margin: "0 0 -4px" }}>{nov5.verb}.</p>
      </div>

      <div style={{ marginTop: 26 }}>
        <Plate height={150} pad={13}>
          <div style={{ display: "flex", gap: 18, flexGrow: 1 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, width: 7 * cell + 6 * 4, alignContent: "flex-start" }}>
              {Array.from({ length: month.lead }, (_, i) => (
                <i key={`l${i}`} style={{ width: cell, height: cell }} />
              ))}
              {month.days.map((n, d) => {
                const here = d + 1 === 5;
                return <i key={d} style={{ width: cell, height: cell, boxSizing: "border-box", background: here ? C.blue : n ? C.ink : "transparent", border: `1px solid ${here ? C.blue : n ? C.ink : C.hair}` }} />;
              })}
            </div>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flexGrow: 1 }}>
              <p className={M} style={{ ...label, fontSize: 10 }}>Pl. {two(c.story.nov5 + 1)} · {month.long}</p>
              <p className={M} style={{ ...label, fontSize: 10, color: C.ink, display: "flex", alignItems: "center", gap: 6 }}>
                <Mark size={8} />
                {nov5.date}
              </p>
            </div>
          </div>
        </Plate>
      </div>

      <div style={{ marginTop: "auto" }}>
        <Row name="Traded" first>
          <p className={M} style={{ fontSize: 15, letterSpacing: "0.04em", margin: 0, fontWeight: 500 }}>{nov5.tickers.join("  ")}</p>
        </Row>
        <div style={{ borderTop: `1px solid ${C.hair}`, padding: "10px 0 11px", background: C.paper }}>
          <p style={{ ...body, fontSize: 15.5 }}>{nov5.fact}</p>
        </div>
        <div style={{ borderTop: `1px solid ${C.hair}`, paddingTop: 10, background: C.paper }}>
          <p className={M} style={label}>From your quiz</p>
          <p style={{ ...body, fontSize: 15.5, color: C.grey, marginTop: 7 }}>{nov5.said}</p>
          <p className={D} style={{ fontSize: 28, lineHeight: 1.05, margin: "3px 0 0" }}>{nov5.did}</p>
        </div>
      </div>
    </Screen>
  );
}

function NamePlate({ name, height, max, n }: { name: string; height: number; max: number; n: string }) {
  return (
    <Plate height={height} pad={16}>
      <p className={M} style={{ ...label, fontSize: 10 }}>Pl. {n}</p>
      <p className={D} style={{ fontSize: fitName(name, 296, max, 0.5), lineHeight: 0.94, letterSpacing: "-0.015em", margin: "auto 0 0" }}>
        {name}
        <Mark size={11} style={{ display: "inline-flex", marginLeft: 7 }} />
      </p>
    </Plate>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Screen chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <p className={M} style={label}>Your archetype · your {c.year}</p>
      <div style={{ marginTop: 16 }}>
        <NamePlate name={finale.archetype} height={330} max={92} n={two(c.story.finale + 1)} />
      </div>
      <p style={{ ...body, fontSize: 18.5, marginTop: 24, background: C.paper }}>{finale.roast}</p>

      <div style={{ marginTop: "auto" }}>
        {finale.stats.map((s, i) => (
          <Row key={s.label} name={s.label} first={i === 0}>
            <p className={D} style={value}>{s.value}</p>
          </Row>
        ))}
      </div>
    </Screen>
  );
}

/** Share card: flex layout, solid fills, borders and text only. */
export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Screen height={693}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: `1px solid ${C.ink}`, paddingBottom: 9 }}>
        <p style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em", margin: 0 }}>{c.app}</p>
        <p className={M} style={{ ...label, fontSize: 11 }}>My {c.year} archetype</p>
      </div>
      <div style={{ marginTop: 16, display: "flex", flexDirection: "column" }}>
        <NamePlate name={card.archetype} height={216} max={80} n={two(c.story.finale + 1)} />
      </div>
      <p style={{ ...body, fontSize: 15, marginTop: 16, background: C.paper }}>{card.roast}</p>

      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column" }}>
        <Row name="Trades" first>
          <p className={D} style={{ ...value, fontSize: 27 }}>{card.trades}</p>
        </Row>
        <Row name="Top three">
          <p className={M} style={{ fontSize: 14.5, letterSpacing: "0.04em", margin: 0, fontWeight: 500 }}>{card.tickers.join("  ")}</p>
        </Row>
        <Row name="Busiest month">
          <p className={D} style={{ ...value, fontSize: 27 }}>{card.busiestMonth}</p>
        </Row>
        <div className={M} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `1px solid ${C.ink}`, paddingTop: 10, background: C.paper }}>
          <p style={label}>Make yours</p>
          <p style={{ fontSize: 12.5, margin: 0, fontWeight: 500 }}>{card.address}</p>
        </div>
      </div>
    </Screen>
  );
}
