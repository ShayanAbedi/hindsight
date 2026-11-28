import type { CSSProperties, ReactNode } from "react";
import { fitName, type Content } from "./content";
import { serif } from "./fonts";

/**
 * r2 v04 Print Room. Each fact is a small print on warm paper: a sheet with a
 * plate mark, everything inside pulled in one green ink, signed underneath in
 * italics like an edition (1/1, title, year). Every screen is centred on one axis.
 */
const C = {
  ground: "#F2EDE2",
  sheet: "#FBF8F1",
  ink: "#231F1A",
  pencil: "#6C6457",
  mark: "#CBC2B0",
  green: "#1E5B46",
} as const;

const S = serif.className;
const SHEET = 334;

const caps: CSSProperties = { fontSize: 11, lineHeight: 1.2, letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 500, margin: 0, color: C.pencil };
const centre: CSSProperties = { textAlign: "center", margin: 0 };

function Room({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div className={S} style={{ width: 390, height, background: C.ground, color: C.ink, fontVariantNumeric: "lining-nums", display: "flex", flexDirection: "column" }}>
      {chrome}
      <div style={{ padding: chrome ? "16px 28px 26px" : "26px 28px 26px", flexGrow: 1, display: "flex", flexDirection: "column", alignItems: "center", minHeight: 0 }}>{children}</div>
    </div>
  );
}

/** Story chrome: fine segments, the green one live, a count and a text pause in pencil italics. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ padding: "15px 28px 0" }}>
      <div style={{ display: "flex", gap: 4 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 1.5, background: i < at ? C.ink : C.mark, position: "relative" }}>
            {i === at && <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "58%", background: C.green }} />}
          </span>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 9 }}>
        <p style={{ fontSize: 14, lineHeight: 1, fontStyle: "italic", margin: 0, color: C.pencil }}>
          {at + 1} of {total}
        </p>
        <p role="img" aria-label="Pause" style={{ fontSize: 14, lineHeight: 1, fontStyle: "italic", margin: 0, color: C.pencil, display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ display: "flex", gap: 3 }}>
            <i style={{ width: 1.5, height: 9, background: C.ink }} />
            <i style={{ width: 1.5, height: 9, background: C.ink }} />
          </span>
          Pause
        </p>
      </div>
    </div>
  );
}

/**
 * The print: a sheet of lighter paper, a plate mark pressed into it, the
 * image inside in green, and the pencil line beneath: edition, title, year.
 */
function Print({ title, year, height, children, width = SHEET, justify = "center" }: { title: string; year: number; height: number; children: ReactNode; width?: number; justify?: CSSProperties["justifyContent"] }) {
  return (
    <div style={{ width, background: C.sheet, border: `1px solid ${C.mark}`, padding: "13px 13px 9px", display: "flex", flexDirection: "column", boxSizing: "border-box", flex: "none" }}>
      <div style={{ height, border: `1px solid ${C.mark}`, color: C.green, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: justify, padding: 14, boxSizing: "border-box" }}>{children}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "7px 2px 0", fontStyle: "italic", fontSize: 13.5, lineHeight: 1.1, color: C.pencil }}>
        <span>1/1</span>
        <span>{title}</span>
        <span>{year}</span>
      </div>
    </div>
  );
}

function Columns({ items }: { items: { label: string; value: string; note?: string }[] }) {
  return (
    <div style={{ display: "flex", alignSelf: "stretch", borderTop: `1px solid ${C.ink}`, paddingTop: 12 }}>
      {items.map((it, i) => (
        <div key={it.label} style={{ flexGrow: 1, flexBasis: 0, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", borderLeft: i ? `1px solid ${C.mark}` : "none" }}>
          <p style={{ ...centre, fontSize: 34, lineHeight: 1, fontWeight: 500 }}>{it.value}</p>
          {it.note && <p style={{ ...centre, fontSize: 15, lineHeight: 1.2, fontStyle: "italic", color: C.pencil, marginTop: 2 }}>{it.note}</p>}
          <p style={{ ...caps, ...centre, fontSize: 10.5, marginTop: 6 }}>{it.label}</p>
        </div>
      ))}
    </div>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Room>
      <p style={{ ...caps, color: C.ink }}>{c.app}</p>
      <div style={{ marginTop: 44 }}>
        <Print title="Your year" year={c.year} height={150} width={150}>
          <i style={{ width: 13, height: 13, borderRadius: 7, background: C.green }} />
        </Print>
      </div>
      <h1 style={{ ...centre, fontSize: 72, lineHeight: 0.94, fontWeight: 500, letterSpacing: "-0.02em", marginTop: 34 }}>
        {c.landing.lead}
        <br />
        <i style={{ fontWeight: 400 }}>{c.landing.tail}</i>
      </h1>
      <p style={{ ...centre, fontSize: 20.5, lineHeight: 1.32, marginTop: 20, maxWidth: 300 }}>{c.landing.support}</p>

      <div style={{ marginTop: "auto", alignSelf: "stretch" }}>
        <div style={{ background: C.green, color: C.sheet, padding: "18px 20px 19px", fontSize: 20, fontWeight: 500, lineHeight: 1, display: "flex", justifyContent: "center", gap: 12 }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <p style={{ ...centre, fontSize: 15.5, lineHeight: 1.35, fontStyle: "italic", color: C.pencil, marginTop: 12 }}>{c.landing.trust}</p>
      </div>
    </Room>
  );
}

export function TradeCount({ c }: { c: Content }) {
  const { raw } = c.trades;
  return (
    <Room chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <p style={caps}>Trades · your {c.year}</p>
      <div style={{ marginTop: 16 }}>
        <Print title="The count" year={c.year} height={470}>
          <p style={{ ...centre, fontSize: 23, lineHeight: 1, fontStyle: "italic" }}>You made</p>
          <p style={{ ...centre, fontSize: 176, lineHeight: 0.84, fontWeight: 500, letterSpacing: "-0.03em", marginTop: 6 }}>{c.trades.total}</p>
          <p style={{ ...centre, fontSize: 44, lineHeight: 1, fontStyle: "italic", marginTop: 2 }}>{c.trades.unit}.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, width: 15 * 17 - 6, marginTop: 26 }}>
            {Array.from({ length: raw.trades }, (_, i) => (
              <i key={i} style={{ width: 11, height: 11, borderRadius: 6, boxSizing: "border-box", background: i < raw.buys ? C.green : "transparent", border: `1.2px solid ${C.green}` }} />
            ))}
          </div>
        </Print>
      </div>
      <div style={{ marginTop: "auto", alignSelf: "stretch" }}>
        <Columns
          items={[
            { label: "Buys", value: c.trades.buys },
            { label: "Sells", value: c.trades.sells },
            { label: "Tickers traded", value: c.trades.tickers },
          ]}
        />
      </div>
    </Room>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  const cell = 10.4;
  return (
    <Room chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <p style={caps}>Trade days · your {c.year}</p>
      <h2 style={{ ...centre, fontSize: 36, lineHeight: 1, fontWeight: 500, letterSpacing: "-0.015em", marginTop: 10, whiteSpace: "nowrap" }}>
        You traded on {calendar.tradingDays} <i style={{ fontWeight: 400 }}>days.</i>
      </h2>
      <div style={{ marginTop: 16 }}>
        <Print title="The calendar" year={c.year} height={436} justify="space-between">
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignContent: "space-between", rowGap: 8, alignSelf: "stretch", flexGrow: 1 }}>
            {calendar.months.map((m) => (
              <div key={m.index} style={{ width: 7 * cell + 6 * 2 }}>
                <p style={{ fontSize: 14, lineHeight: 1, fontStyle: "italic", fontWeight: m.busiest ? 700 : 400, margin: 0, display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${m.busiest ? C.green : "transparent"}`, paddingBottom: 3 }}>
                  <span>{m.long}</span>
                  <span style={{ fontStyle: "normal", fontSize: 12.5 }}>{m.trades}</span>
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 2, marginTop: 5 }}>
                  {Array.from({ length: m.lead }, (_, i) => (
                    <i key={`l${i}`} style={{ width: cell, height: cell }} />
                  ))}
                  {m.days.map((n, d) => {
                    const peak = m.index === calendar.busiestDay.month && d + 1 === calendar.busiestDay.day;
                    return (
                      <span key={d} style={{ width: cell, height: cell, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <i style={{ width: n ? (peak ? cell : cell - 2.4) : 2, height: n ? (peak ? cell : cell - 2.4) : 2, borderRadius: cell, boxSizing: "border-box", background: n && !peak ? C.green : n ? "transparent" : C.mark, border: peak ? `2.6px solid ${C.green}` : "none" }} />
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Print>
      </div>
      <div style={{ marginTop: "auto", alignSelf: "stretch" }}>
        <Columns
          items={[
            { label: "Busiest month", value: calendar.busiestMonth.name, note: `${calendar.busiestMonth.trades} trades` },
            { label: "Busiest day, ringed", value: calendar.busiestDay.label, note: `${calendar.busiestDay.trades} trades` },
          ]}
        />
      </div>
    </Room>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  return (
    <Room chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <p style={caps}>
        {nov5.date} · {nov5.title}
      </p>
      <div style={{ marginTop: 16 }}>
        <Print title={nov5.date} year={c.year} height={372}>
          <p style={{ ...centre, fontSize: 23, lineHeight: 1, fontStyle: "italic" }}>On {nov5.date}, you made</p>
          <p style={{ ...centre, fontSize: 196, lineHeight: 0.84, fontWeight: 500, marginTop: 6 }}>{nov5.count}</p>
          <p style={{ ...centre, fontSize: 46, lineHeight: 1, fontStyle: "italic", marginTop: 2 }}>{nov5.verb}.</p>
          <p style={{ ...caps, ...centre, color: C.green, fontSize: 14, letterSpacing: "0.18em", marginTop: 24 }}>{nov5.tickers.join("  ·  ")}</p>
        </Print>
      </div>
      <p style={{ ...centre, fontSize: 19.5, lineHeight: 1.32, fontStyle: "italic", marginTop: 20, maxWidth: 310 }}>{nov5.fact}</p>

      <div style={{ marginTop: "auto", alignSelf: "stretch", borderTop: `1px solid ${C.ink}`, paddingTop: 12, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <p style={caps}>From your quiz</p>
        <p style={{ ...centre, fontSize: 18.5, lineHeight: 1.25, fontStyle: "italic", color: C.pencil, marginTop: 8 }}>{nov5.said}</p>
        <p style={{ ...centre, fontSize: 30, lineHeight: 1.06, fontWeight: 500, marginTop: 2 }}>{nov5.did}</p>
      </div>
    </Room>
  );
}

function NamePrint({ name, year, height, max }: { name: string; year: number; height: number; max: number }) {
  return (
    <Print title="Your archetype" year={year} height={height}>
      <p style={{ ...centre, fontSize: fitName(name, 272, max, 0.52), lineHeight: 0.94, fontWeight: 500, letterSpacing: "-0.02em" }}>{name}</p>
      <i style={{ width: 9, height: 9, borderRadius: 5, background: C.green, marginTop: 22 }} />
    </Print>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Room chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <p style={caps}>Your archetype · your {c.year}</p>
      <div style={{ marginTop: 16 }}>
        <NamePrint name={finale.archetype} year={c.year} height={330} max={86} />
      </div>
      <p style={{ ...centre, fontSize: 20.5, lineHeight: 1.32, marginTop: 22, maxWidth: 322 }}>{finale.roast}</p>
      <div style={{ marginTop: "auto", alignSelf: "stretch" }}>
        <Columns items={finale.stats} />
      </div>
    </Room>
  );
}

/** Share card: flex layout, solid fills, borders, text and round dots only. */
export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Room height={693}>
      <div style={{ display: "flex", justifyContent: "space-between", alignSelf: "stretch" }}>
        <p style={{ ...caps, color: C.ink }}>{c.app}</p>
        <p style={caps}>My {c.year}</p>
      </div>
      <div style={{ marginTop: 14, display: "flex" }}>
        <NamePrint name={card.archetype} year={c.year} height={236} max={76} />
      </div>
      <p style={{ ...centre, fontSize: 17.5, lineHeight: 1.32, marginTop: 16, maxWidth: 326 }}>{card.roast}</p>

      <div style={{ marginTop: "auto", alignSelf: "stretch", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", borderTop: `1px solid ${C.ink}`, paddingTop: 11 }}>
          <div style={{ width: 78, flex: "none", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <p style={{ ...centre, fontSize: 31, lineHeight: 1, fontWeight: 500 }}>{card.trades}</p>
            <p style={{ ...caps, ...centre, fontSize: 10.5, marginTop: 6 }}>Trades</p>
          </div>
          <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", alignItems: "center", borderLeft: `1px solid ${C.mark}`, borderRight: `1px solid ${C.mark}` }}>
            <p style={{ ...caps, ...centre, fontSize: 12.5, letterSpacing: "0.06em", color: C.ink, lineHeight: "31px", fontWeight: 600, whiteSpace: "nowrap" }}>{card.tickers.join(" · ")}</p>
            <p style={{ ...caps, ...centre, fontSize: 10.5, marginTop: 6 }}>Top three</p>
          </div>
          <div style={{ width: 112, flex: "none", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <p style={{ ...centre, fontSize: 31, lineHeight: 1, fontWeight: 500 }}>{card.busiestMonth}</p>
            <p style={{ ...caps, ...centre, fontSize: 10.5, marginTop: 6 }}>Busiest month</p>
          </div>
        </div>
        <p style={{ ...centre, fontSize: 15.5, lineHeight: 1, marginTop: 16 }}>
          <span style={{ fontStyle: "italic", color: C.pencil }}>Make yours at </span>
          <span style={{ fontWeight: 600 }}>{card.address}</span>
        </p>
      </div>
    </Room>
  );
}
