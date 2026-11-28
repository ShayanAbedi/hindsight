import type { CSSProperties, ReactNode } from "react";
import type { Content } from "./content";
import { display, mono } from "./fonts";
import "./v04.css";

/**
 * v04 Year Orbit. Night sky, cream type, one gold. Quiet. Signature: the year
 * as a single thin ring, January at the top and running clockwise; every
 * screen marks its facts on that ring and sets the words inside it.
 */
const C = {
  night: "#0D1326",
  cream: "#EFE7D4",
  gold: "#D8A84A",
  muted: "#98A0BC",
  hair: "rgba(239,231,212,0.2)",
} as const;

const D = display.className;
const M = mono.className;

const label: CSSProperties = { fontSize: 10.5, lineHeight: 1, letterSpacing: "0.2em", textTransform: "uppercase", margin: 0, color: C.muted };

type RingMode = "plain" | "days" | "split" | "mark";

/** Every day of the year in order, with its trade count. */
function yearDays(c: Content) {
  return c.calendar.months.flatMap((m) => m.days.map((n, d) => ({ month: m.index, day: d + 1, n, busiest: m.busiest })));
}

function Ring({ size, c, mode, children, bleed = false }: { size: number; c: Content; mode: RingMode; children?: ReactNode; bleed?: boolean }) {
  const days = yearDays(c);
  const total = days.length;
  const mid = size / 2;
  const R = mid - 26;
  const polar = (t: number, r: number): [number, number] => {
    const a = t * Math.PI * 2 - Math.PI / 2;
    return [mid + Math.cos(a) * r, mid + Math.sin(a) * r];
  };
  const starts = c.calendar.months.map((m, i, all) => {
    const start = all.slice(0, i).reduce((sum, earlier) => sum + earlier.days.length, 0);
    return { ...m, start, end: start + m.days.length };
  });
  const [markMonth, markDay] = c.calendar.busiestDay.iso.split("-").slice(1).map(Number);
  const markIndex = days.findIndex((d) => d.month === markMonth - 1 && d.day === markDay);
  const markT = (markIndex + 0.5) / total;
  const busy = starts.find((m) => m.busiest);
  const arc = (from: number, to: number, r: number) => {
    const [x0, y0] = polar(from, r);
    const [x1, y1] = polar(to, r);
    return `M ${x0} ${y0} A ${r} ${r} 0 ${to - from > 0.5 ? 1 : 0} 1 ${x1} ${y1}`;
  };
  const { buys, trades } = c.trades.raw;

  return (
    <div style={{ width: size, height: size, position: "relative", flex: "none" }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <circle cx={mid} cy={mid} r={R} fill="none" stroke={C.cream} strokeOpacity="0.32" strokeWidth="1" />
        {starts.map((m) => {
          const [x0, y0] = polar(m.start / total, R - 5);
          const [x1, y1] = polar(m.start / total, R + 5);
          const [lx, ly] = polar((m.start + m.end) / 2 / total, R + 15);
          return (
            <g key={m.index}>
              <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={C.cream} strokeOpacity="0.6" strokeWidth="1" />
              {!bleed && (
                <text x={lx} y={ly} className={M} fontSize="8.5" letterSpacing="1.2" textAnchor="middle" dominantBaseline="middle" fill={mode === "days" && m.busiest ? C.gold : C.muted}>
                  {m.short.toUpperCase()}
                </text>
              )}
            </g>
          );
        })}

        {mode === "split" &&
          Array.from({ length: trades }, (_, i) => {
            const [x0, y0] = polar((i + 0.5) / trades, R - 6);
            const [x1, y1] = polar((i + 0.5) / trades, R - 20);
            return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={i < buys ? C.gold : C.cream} strokeOpacity={i < buys ? 1 : 0.75} strokeWidth="1.6" />;
          })}

        {mode !== "split" &&
          days.map((d, i) => {
            if (!d.n) return null;
            const t = (i + 0.5) / total;
            const long = mode === "days" ? 7 + d.n * 5 : 6;
            const [x0, y0] = polar(t, R - 5);
            const [x1, y1] = polar(t, R - 5 - long);
            const lit = mode === "days";
            return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={lit && d.busiest ? C.gold : C.cream} strokeOpacity={lit ? (d.busiest ? 1 : 0.8) : 0.3} strokeWidth={lit ? 1.5 : 1} />;
          })}

        {mode === "days" && busy && <path d={arc(busy.start / total, busy.end / total, R)} fill="none" stroke={C.gold} strokeWidth="3" />}

        {(mode === "days" || mode === "mark") && markIndex >= 0 && (
          <g>
            {mode === "mark" && <line x1={polar(markT, R)[0]} y1={polar(markT, R)[1]} x2={polar(markT, R * 0.72)[0]} y2={polar(markT, R * 0.72)[1]} stroke={C.gold} strokeWidth="1" />}
            <circle cx={polar(markT, R)[0]} cy={polar(markT, R)[1]} r={mode === "mark" ? 7 : 4.5} fill={mode === "mark" ? C.gold : C.cream} />
            {mode === "mark" && <circle cx={polar(markT, R)[0]} cy={polar(markT, R)[1]} r="13" fill="none" stroke={C.gold} strokeOpacity="0.55" strokeWidth="1" />}
          </g>
        )}

        {(mode === "plain" || mode === "split") && (
          <g className="v04-orbit" style={{ transform: mode === "plain" ? "rotate(-52deg)" : undefined }}>
            <circle cx={mid} cy={mid - R} r="5" fill={C.gold} />
          </g>
        )}
      </svg>
      {children && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>{children}</div>
      )}
    </div>
  );
}

const STARS =
  "radial-gradient(1px 1px at 12% 9%, rgba(239,231,212,0.7) 50%, transparent 51%), radial-gradient(1px 1px at 78% 16%, rgba(239,231,212,0.5) 50%, transparent 51%), radial-gradient(1.5px 1.5px at 88% 62%, rgba(239,231,212,0.55) 50%, transparent 51%), radial-gradient(1px 1px at 7% 71%, rgba(239,231,212,0.5) 50%, transparent 51%), radial-gradient(1px 1px at 46% 93%, rgba(239,231,212,0.45) 50%, transparent 51%), radial-gradient(1px 1px at 31% 38%, rgba(239,231,212,0.35) 50%, transparent 51%), radial-gradient(1px 1px at 93% 88%, rgba(239,231,212,0.5) 50%, transparent 51%)";

function Sky({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div className={D} style={{ width: 390, height, background: C.night, backgroundImage: STARS, color: C.cream, fontVariantNumeric: "lining-nums", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
      {chrome}
      <div style={{ padding: chrome ? "20px 26px 26px" : "26px 26px 26px", flex: 1, display: "flex", flexDirection: "column", alignItems: "center", minHeight: 0, position: "relative" }}>{children}</div>
    </div>
  );
}

/** Story chrome: hairline segments and a ringed pause mark. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 26px 0" }}>
      <div style={{ display: "flex", gap: 4, flex: 1 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 1.5, background: i < at ? C.cream : C.hair, position: "relative" }}>
            {i === at && <span style={{ position: "absolute", inset: 0, width: "58%", background: C.gold }} />}
          </span>
        ))}
      </div>
      <span role="img" aria-label="Pause" style={{ width: 24, height: 24, borderRadius: 12, border: `1px solid ${C.cream}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 3.5 }}>
        <i style={{ width: 1.5, height: 8, background: C.cream }} />
        <i style={{ width: 1.5, height: 8, background: C.cream }} />
      </span>
    </div>
  );
}

function Trio({ items }: { items: { label: string; value: string; gold?: boolean }[] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${items.length}, 1fr)`, width: "100%", borderTop: `1px solid ${C.hair}` }}>
      {items.map((it, i) => (
        <div key={it.label} style={{ textAlign: "center", padding: "14px 4px 0", borderLeft: i ? `1px solid ${C.hair}` : "none" }}>
          <p style={{ fontSize: 42, lineHeight: 1, fontWeight: 400, margin: 0, color: it.gold ? C.gold : C.cream }}>{it.value}</p>
          <p className={M} style={{ ...label, marginTop: 9 }}>{it.label}</p>
        </div>
      ))}
    </div>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Sky>
      <div style={{ position: "absolute", top: -150, right: -230 }}>
        <Ring size={560} c={c} mode="plain" bleed />
      </div>
      <div className={M} style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
        <p style={{ ...label, color: C.cream }}>{c.app}</p>
      </div>

      <div style={{ width: "100%", marginTop: 318 }}>
        <h1 style={{ fontSize: 80, lineHeight: 0.92, fontWeight: 300, margin: 0, letterSpacing: "-0.02em" }}>
          Your {c.year},
          <br />
          <i style={{ color: C.gold, fontWeight: 400 }}>as a story.</i>
        </h1>
        <p style={{ fontSize: 22, lineHeight: 1.28, fontWeight: 500, margin: "22px 0 0", maxWidth: 310 }}>{c.landing.support}</p>
      </div>

      <div style={{ marginTop: "auto", width: "100%" }}>
        <div className={M} style={{ background: C.cream, color: C.night, borderRadius: 30, padding: "19px 24px", fontSize: 13, fontWeight: 500, letterSpacing: "0.14em", textTransform: "uppercase", display: "flex", justifyContent: "space-between" }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <p className={M} style={{ fontSize: 11.5, lineHeight: 1.55, color: C.muted, margin: "14px 4px 0" }}>{c.landing.trust}</p>
      </div>
    </Sky>
  );
}

export function TradeCount({ c }: { c: Content }) {
  return (
    <Sky chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <p className={M} style={label}>Trades · your {c.year}</p>
      <div style={{ marginTop: "auto" }}>
        <Ring size={346} c={c} mode="split">
          <p style={{ fontSize: 24, lineHeight: 1, fontStyle: "italic", margin: 0 }}>You made</p>
          <p style={{ fontSize: 148, lineHeight: 0.86, fontWeight: 300, margin: "4px 0 0", letterSpacing: "-0.03em" }}>{c.trades.total}</p>
          <p style={{ fontSize: 38, lineHeight: 1, fontStyle: "italic", margin: "2px 0 0", color: C.gold }}>{c.trades.unit}.</p>
        </Ring>
      </div>
      <p className={M} style={{ ...label, marginTop: 18, display: "flex", gap: 18 }}>
        <span style={{ color: C.gold }}>— buys {c.trades.buyPct}%</span>
        <span style={{ color: C.cream }}>— sells {100 - c.trades.buyPct}%</span>
      </p>
      <div style={{ marginTop: "auto", width: "100%" }}>
        <Trio
          items={[
            { label: "Buys", value: c.trades.buys, gold: true },
            { label: "Sells", value: c.trades.sells },
            { label: "Tickers", value: c.trades.tickers },
          ]}
        />
      </div>
    </Sky>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  return (
    <Sky chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <p className={M} style={label}>Trade days · your {c.year}</p>
      <div style={{ marginTop: "auto" }}>
        <Ring size={346} c={c} mode="days">
          <p style={{ fontSize: 22, lineHeight: 1, fontStyle: "italic", margin: 0 }}>You traded on</p>
          <p style={{ fontSize: 124, lineHeight: 0.86, fontWeight: 300, margin: "4px 0 0", letterSpacing: "-0.02em" }}>{calendar.tradingDays}</p>
          <p style={{ fontSize: 34, lineHeight: 1, fontStyle: "italic", margin: "2px 0 0" }}>days.</p>
        </Ring>
      </div>
      <p className={M} style={{ ...label, marginTop: 18 }}>One line per trade day</p>

      <div style={{ marginTop: "auto", width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr", borderTop: `1px solid ${C.hair}` }}>
        <div style={{ textAlign: "center", padding: "14px 4px 0" }}>
          <p className={M} style={label}>Busiest month</p>
          <p style={{ fontSize: 44, lineHeight: 1, margin: "10px 0 0", color: C.gold }}>{calendar.busiestMonth.name}</p>
          <p style={{ fontSize: 19, lineHeight: 1.2, fontStyle: "italic", margin: "4px 0 0" }}>{calendar.busiestMonth.trades} trades</p>
        </div>
        <div style={{ textAlign: "center", padding: "14px 4px 0", borderLeft: `1px solid ${C.hair}` }}>
          <p className={M} style={label}>Busiest day</p>
          <p style={{ fontSize: 44, lineHeight: 1, margin: "10px 0 0" }}>{calendar.busiestDay.label}</p>
          <p style={{ fontSize: 19, lineHeight: 1.2, fontStyle: "italic", margin: "4px 0 0" }}>{calendar.busiestDay.trades} trades</p>
        </div>
      </div>
    </Sky>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  return (
    <Sky chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <p className={M} style={{ ...label, color: C.gold }}>
        {nov5.date} · {nov5.title}
      </p>
      <div style={{ marginTop: 34 }}>
        <Ring size={346} c={c} mode="mark">
          <p style={{ fontSize: 22, lineHeight: 1, fontStyle: "italic", margin: 0 }}>On {nov5.date}, you made</p>
          <p style={{ fontSize: 168, lineHeight: 0.82, fontWeight: 300, margin: "6px 0 0", color: C.gold }}>{nov5.count}</p>
          <p style={{ fontSize: 38, lineHeight: 1, fontStyle: "italic", margin: "6px 0 0" }}>{nov5.verb}.</p>
        </Ring>
      </div>
      <p className={M} style={{ fontSize: 15, letterSpacing: "0.2em", margin: "18px 0 0", color: C.cream }}>{nov5.tickers.join("  ·  ")}</p>
      <p style={{ fontSize: 20, lineHeight: 1.28, fontWeight: 500, fontStyle: "italic", margin: "14px 0 0", textAlign: "center", color: C.muted }}>{nov5.fact}</p>

      <div style={{ marginTop: "auto", width: "100%", borderTop: `1px solid ${C.hair}`, paddingTop: 16, textAlign: "center" }}>
        <p className={M} style={label}>From your quiz</p>
        <p style={{ fontSize: 20, lineHeight: 1.2, fontStyle: "italic", margin: "10px 0 0", color: C.muted }}>{nov5.said}</p>
        <p style={{ fontSize: 31, lineHeight: 1.08, fontWeight: 500, margin: "3px 0 0" }}>{nov5.did}</p>
      </div>
    </Sky>
  );
}

function Name({ words, size }: { words: string[]; size: number }) {
  return (
    <p style={{ fontSize: size, lineHeight: 0.92, fontWeight: 500, margin: 0, letterSpacing: "-0.01em" }}>
      {words.map((w, i) => (
        <span key={i} style={{ display: "block", fontStyle: i === words.length - 1 ? "italic" : "normal", color: i === words.length - 1 ? C.gold : C.cream }}>
          {w}
        </span>
      ))}
    </p>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Sky chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <p className={M} style={label}>Your archetype · your {c.year}</p>
      <div style={{ marginTop: 30 }}>
        <Ring size={346} c={c} mode="days">
          <Name words={finale.words} size={64} />
        </Ring>
      </div>
      <p style={{ fontSize: 21, lineHeight: 1.27, fontWeight: 500, fontStyle: "italic", margin: "20px 0 0", textAlign: "center" }}>“{finale.roast}”</p>
      <div style={{ marginTop: "auto", width: "100%" }}>
        <Trio items={finale.stats.map((s, i) => ({ ...s, gold: i === 0 }))} />
      </div>
    </Sky>
  );
}

export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Sky height={693}>
      <div className={M} style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
        <p style={{ ...label, color: C.cream }}>{c.app}</p>
        <p style={label}>My {c.year}</p>
      </div>
      <div style={{ marginTop: 10 }}>
        <Ring size={290} c={c} mode="days">
          <Name words={card.words} size={52} />
        </Ring>
      </div>
      <p style={{ fontSize: 18.5, lineHeight: 1.26, fontWeight: 500, fontStyle: "italic", margin: "10px 0 0", textAlign: "center" }}>“{card.roast}”</p>

      <div style={{ marginTop: "auto", width: "100%" }}>
        <div style={{ display: "grid", gridTemplateColumns: "0.7fr 1.5fr 1.1fr", borderTop: `1px solid ${C.hair}` }}>
          <div style={{ textAlign: "center", padding: "12px 2px 0" }}>
            <p style={{ fontSize: 34, lineHeight: 1, margin: 0, color: C.gold }}>{card.trades}</p>
            <p className={M} style={{ ...label, fontSize: 9.5, marginTop: 8 }}>Trades</p>
          </div>
          <div style={{ textAlign: "center", padding: "12px 2px 0", borderLeft: `1px solid ${C.hair}` }}>
            <p className={M} style={{ fontSize: 13, lineHeight: "34px", letterSpacing: "0.04em", margin: 0, whiteSpace: "nowrap" }}>{card.tickers.join(" · ")}</p>
            <p className={M} style={{ ...label, fontSize: 9.5, marginTop: 8 }}>Top three</p>
          </div>
          <div style={{ textAlign: "center", padding: "12px 2px 0", borderLeft: `1px solid ${C.hair}` }}>
            <p style={{ fontSize: 34, lineHeight: 1, margin: 0 }}>{card.busiestMonth}</p>
            <p className={M} style={{ ...label, fontSize: 9.5, marginTop: 8 }}>Busiest month</p>
          </div>
        </div>
        <p className={M} style={{ fontSize: 12, letterSpacing: "0.1em", textAlign: "center", margin: "16px 0 0", color: C.gold }}>{card.address}</p>
      </div>
    </Sky>
  );
}
