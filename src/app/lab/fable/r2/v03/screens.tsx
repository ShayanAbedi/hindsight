import type { CSSProperties, ReactNode } from "react";
import { fitName, type Content } from "./content";
import { mono, sans } from "./fonts";

/**
 * r2 v03 Plain Figures. A statistical abstract: ruled tables, thin numerals
 * and no colour at all. The index's vertical grid becomes horizontal table
 * rules, and the accent is weight: one bold figure among light ones.
 */
const C = {
  paper: "#FBFBF8",
  ink: "#111111",
  grey: "#5C5C5A",
  rule: "#D9D9D4",
  tint: "#C8C8C3",
} as const;

const G = sans.className;
const M = mono.className;
const MARGIN = 26;

const label: CSSProperties = { fontSize: 10.5, lineHeight: 1.2, letterSpacing: "0.07em", textTransform: "uppercase", margin: 0, color: C.grey };
const thin: CSSProperties = { fontWeight: 200, letterSpacing: "-0.055em", margin: 0 };
const bold: CSSProperties = { fontWeight: 700, letterSpacing: "-0.03em", margin: 0 };
const THICK = `2px solid ${C.ink}`;
const THIN = `1px solid ${C.ink}`;
const LIGHT = `1px solid ${C.rule}`;

function Sheet({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div className={G} style={{ width: 390, height, background: C.paper, color: C.ink, fontVariantNumeric: "tabular-nums", display: "flex", flexDirection: "column" }}>
      {chrome}
      <div style={{ padding: chrome ? `18px ${MARGIN}px 24px` : `24px ${MARGIN}px 24px`, flexGrow: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>{children}</div>
    </div>
  );
}

/** Story chrome: plain bars, solid when passed, and the table number in place of a counter. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ padding: `14px ${MARGIN}px 0` }}>
      <div style={{ display: "flex", gap: 2 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 3, background: i < at ? C.ink : C.rule, position: "relative" }}>
            {i === at && <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "58%", background: C.ink }} />}
          </span>
        ))}
      </div>
      <div className={M} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
        <p style={{ ...label, color: C.ink }}>
          Table {at + 1} <span style={{ color: C.grey }}>of {total}</span>
        </p>
        <p role="img" aria-label="Pause" style={{ ...label, color: C.ink, display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ display: "flex", gap: 2.5 }}>
            <i style={{ width: 2.5, height: 9, background: C.ink }} />
            <i style={{ width: 2.5, height: 9, background: C.ink }} />
          </span>
          Pause
        </p>
      </div>
    </div>
  );
}

/** A ruled table: thick rule above, thin under the header, light between rows, thick below. */
function Table({ head, children }: { head?: ReactNode; children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", borderTop: THICK, borderBottom: THICK }}>
      {head && (
        <div className={M} style={{ display: "flex", alignItems: "center", borderBottom: THIN, padding: "6px 0 5px" }}>
          {head}
        </div>
      )}
      {children}
    </div>
  );
}

function Tr({ name, cells, strong, first, widths = [70, 74] }: { name: ReactNode; cells: ReactNode[]; strong?: boolean; first?: boolean; widths?: number[] }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", borderTop: first ? "none" : LIGHT, padding: "7px 0 8px" }}>
      <p style={{ fontSize: 15, lineHeight: 1.15, margin: 0, flexGrow: 1, fontWeight: strong ? 700 : 400 }}>{name}</p>
      {cells.map((cell, i) => (
        <p key={i} style={{ fontSize: 21, lineHeight: 1, margin: 0, width: widths[i], textAlign: "right", fontWeight: strong ? 700 : 300, letterSpacing: "-0.02em", flex: "none" }}>
          {cell}
        </p>
      ))}
    </div>
  );
}

function Th({ name, cols, widths = [70, 74] }: { name: string; cols: string[]; widths?: number[] }) {
  return (
    <>
      <p style={{ ...label, flexGrow: 1 }}>{name}</p>
      {cols.map((col, i) => (
        <p key={col} style={{ ...label, width: widths[i], textAlign: "right", flex: "none" }}>
          {col}
        </p>
      ))}
    </>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Sheet>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: THICK, paddingBottom: 9 }}>
        <p style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em", margin: 0 }}>{c.app}</p>
        <p className={M} style={label}>Abstract of the year {c.year}</p>
      </div>

      <h1 style={{ ...bold, fontSize: 68, lineHeight: 0.96, margin: "96px 0 0", letterSpacing: "-0.045em" }}>
        {c.landing.lead}
        <br />
        <span style={{ fontWeight: 200 }}>{c.landing.tail}</span>
      </h1>
      <p style={{ fontSize: 17.5, lineHeight: 1.42, margin: "22px 0 0", maxWidth: 300 }}>{c.landing.support}</p>

      <div style={{ marginTop: "auto" }}>
        <div style={{ background: C.ink, color: C.paper, padding: "19px 18px", fontSize: 16.5, fontWeight: 600, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <p className={M} style={{ fontSize: 11.5, lineHeight: 1.5, color: C.grey, margin: "12px 0 0" }}>{c.landing.trust}</p>
      </div>
    </Sheet>
  );
}

export function TradeCount({ c }: { c: Content }) {
  const { raw } = c.trades;
  return (
    <Sheet chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <p className={M} style={label}>Trades · your {c.year}</p>
      <p style={{ fontSize: 18, margin: "22px 0 0" }}>You made</p>
      <p style={{ ...thin, fontSize: 196, lineHeight: 0.8, marginTop: 10, marginLeft: -9 }}>{c.trades.total}</p>
      <p style={{ ...bold, fontSize: 44, lineHeight: 1, marginTop: 10 }}>{c.trades.unit}.</p>

      <div aria-hidden style={{ display: "flex", height: 10, marginTop: 30, border: THIN }}>
        <span style={{ flexGrow: raw.buys, flexBasis: 0, background: C.ink }} />
        <span style={{ flexGrow: raw.sells, flexBasis: 0 }} />
      </div>

      <div style={{ marginTop: "auto" }}>
        <Table head={<Th name="Trades" cols={["Count", "Share"]} />}>
          <Tr first name="Buys" cells={[c.trades.buys, `${c.trades.buyPct}%`]} />
          <Tr name="Sells" cells={[c.trades.sells, `${100 - c.trades.buyPct}%`]} />
          <Tr strong name="All trades" cells={[c.trades.total, "100%"]} />
          <div style={{ borderTop: THIN }}>
            <Tr first name="Tickers traded" cells={[c.trades.tickers, ""]} />
          </div>
        </Table>
      </div>
    </Sheet>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  const day = 8;
  return (
    <Sheet chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <p className={M} style={label}>Trade days · your {c.year}</p>
      <h2 style={{ fontSize: 38, lineHeight: 1.02, fontWeight: 300, letterSpacing: "-0.035em", margin: "14px 0 0" }}>
        You traded on <b style={{ fontWeight: 700 }}>{calendar.tradingDays} days.</b>
      </h2>

      <div style={{ marginTop: 18 }}>
        <Table
          head={
            <>
              <p style={{ ...label, width: 40 }}>Month</p>
              <div style={{ display: "flex", justifyContent: "space-between", width: 31 * day }}>
                <p style={label}>1</p>
                <p style={label}>15</p>
                <p style={label}>31</p>
              </div>
              <p style={{ ...label, flexGrow: 1, textAlign: "right" }}>Trades</p>
            </>
          }
        >
          {calendar.months.map((m, i) => (
            <div key={m.index} style={{ display: "flex", alignItems: "center", height: 29, borderTop: i ? LIGHT : "none" }}>
              <p style={{ fontSize: 13.5, lineHeight: 1, margin: 0, width: 40, fontWeight: m.busiest ? 700 : 400 }}>{m.short}</p>
              <div style={{ display: "flex", alignItems: "flex-end", width: 31 * day, height: 19 }}>
                {m.days.map((n, d) => {
                  const peak = m.index === calendar.busiestDay.month && d + 1 === calendar.busiestDay.day;
                  return <i key={d} style={{ width: day - 1.5, marginRight: 1.5, height: n ? (peak ? 19 : 10) : 1, background: n ? C.ink : C.tint }} />;
                })}
              </div>
              <p style={{ fontSize: 15, lineHeight: 1, margin: 0, flexGrow: 1, textAlign: "right", fontWeight: m.busiest ? 700 : 300 }}>{m.trades}</p>
            </div>
          ))}
        </Table>
      </div>

      <div style={{ marginTop: "auto" }}>
        <Table>
          <Tr first name="Busiest month" cells={[`${calendar.busiestMonth.trades} trades`, <b key="m" style={{ fontWeight: 700 }}>{calendar.busiestMonth.name}</b>]} widths={[104, 100]} />
          <Tr name="Busiest day" cells={[`${calendar.busiestDay.trades} trades`, <b key="d" style={{ fontWeight: 700 }}>{calendar.busiestDay.label}</b>]} widths={[104, 100]} />
        </Table>
      </div>
    </Sheet>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  return (
    <Sheet chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <p className={M} style={label}>
        {nov5.date} · {nov5.title}
      </p>
      <p style={{ fontSize: 18, margin: "22px 0 0" }}>On {nov5.date}, you made</p>
      <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 8 }}>
        <p style={{ ...thin, fontSize: 224, lineHeight: 0.8, marginLeft: -8 }}>{nov5.count}</p>
        <p style={{ ...bold, fontSize: 48, lineHeight: 1 }}>{nov5.verb}.</p>
      </div>

      <div style={{ marginTop: 34 }}>
        <Table head={<Th name="Traded that day" cols={[]} />}>
          {nov5.tickers.map((t, i) => (
            <div key={t} style={{ display: "flex", alignItems: "baseline", borderTop: i ? LIGHT : "none", padding: "7px 0 8px" }}>
              <p className={M} style={{ ...label, width: 40 }}>{i + 1}</p>
              <p className={M} style={{ fontSize: 16, lineHeight: 1, letterSpacing: "0.04em", fontWeight: 500, margin: 0 }}>{t}</p>
            </div>
          ))}
        </Table>
        <p style={{ fontSize: 14.5, lineHeight: 1.42, color: C.grey, margin: "10px 0 0" }}>
          <span style={{ color: C.ink, fontWeight: 600 }}>Note.</span> {nov5.fact}
        </p>
      </div>

      <div style={{ marginTop: "auto" }}>
        <Table head={<Th name="From your quiz" cols={[]} />}>
          <p style={{ fontSize: 15.5, lineHeight: 1.3, margin: 0, padding: "8px 0 8px", color: C.grey }}>{nov5.said}</p>
          <p style={{ ...bold, fontSize: 23, lineHeight: 1.12, borderTop: LIGHT, padding: "9px 0 10px" }}>{nov5.did}</p>
        </Table>
      </div>
    </Sheet>
  );
}

function Stats({ stats }: { stats: { label: string; value: string }[] }) {
  return (
    <Table>
      {stats.map((s, i) => (
        <Tr key={s.label} first={i === 0} strong={i === 0} name={s.label} cells={[s.value]} widths={[140]} />
      ))}
    </Table>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Sheet chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <p className={M} style={label}>Your archetype · your {c.year}</p>
      <h2 style={{ ...bold, fontSize: fitName(finale.archetype, 338, 78, 0.62), lineHeight: 0.96, letterSpacing: "-0.045em", marginTop: 96 }}>{finale.archetype}</h2>
      <p style={{ fontSize: 18.5, lineHeight: 1.45, fontWeight: 300, margin: "26px 0 0" }}>{finale.roast}</p>
      <div style={{ marginTop: "auto" }}>
        <Stats stats={finale.stats} />
      </div>
    </Sheet>
  );
}

/** Share card: flex layout, solid fills, borders and text only. */
export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  const peak = Math.max(1, ...card.monthly.map((m) => m.trades));
  return (
    <Sheet height={693}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: THICK, paddingBottom: 9 }}>
        <p style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em", margin: 0 }}>{c.app}</p>
        <p className={M} style={label}>My {c.year} archetype</p>
      </div>
      <h2 style={{ ...bold, fontSize: fitName(card.archetype, 338, 70, 0.62), lineHeight: 0.96, letterSpacing: "-0.045em", marginTop: 40 }}>{card.archetype}</h2>
      <p style={{ fontSize: 15.5, lineHeight: 1.45, fontWeight: 300, margin: "18px 0 0" }}>{card.roast}</p>

      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "flex-end", height: 46 }}>
          {card.monthly.map((m) => (
            <div key={m.short} style={{ flexGrow: 1, flexBasis: 0, marginRight: 3, height: Math.max(2, Math.round((m.trades / peak) * 46)), background: m.busiest ? C.ink : C.tint }} />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", borderTop: THICK, borderBottom: THICK, marginTop: 0 }}>
          <Tr first strong name="Trades" cells={[card.trades]} widths={[140]} />
          <div style={{ display: "flex", alignItems: "baseline", borderTop: LIGHT, padding: "7px 0 8px" }}>
            <p style={{ fontSize: 15, lineHeight: 1.15, margin: 0, flexGrow: 1 }}>Top three</p>
            <p className={M} style={{ fontSize: 15, lineHeight: 1, letterSpacing: "0.04em", fontWeight: 500, margin: 0 }}>{card.tickers.join("  ")}</p>
          </div>
          <Tr name="Busiest month" cells={[card.busiestMonth]} widths={[140]} />
        </div>
        <div className={M} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 10 }}>
          <p style={label}>Make yours</p>
          <p style={{ fontSize: 12.5, margin: 0, fontWeight: 500 }}>{card.address}</p>
        </div>
      </div>
    </Sheet>
  );
}
