import type { CSSProperties, ReactNode } from "react";
import type { Content } from "./content";
import { display, typed } from "./fonts";
import { BINOMIAL } from "./latin";
import "./v08.css";

/**
 * v08 Field Guide. A naturalist's notebook: graph paper, moss-green ink, rust
 * for the notable, manila tags. Signature: each screen is a numbered plate with
 * a figure drawn from the data (tally gates, a frond with one pair of leaves
 * per month) and a tied-on specimen tag; the archetype is written up as a species.
 */
const C = {
  paper: "#F3EEDC",
  moss: "#2F4A32",
  sepia: "#6A4E2C",
  rust: "#A63C2B",
  manila: "#E7D5A6",
  tagInk: "#3A2C17",
  /** Rust darkened for text on a manila tag. */
  tagRust: "#8F3122",
} as const;

const D = display.className;
const K = typed.className;
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII"];

const note: CSSProperties = { fontSize: 14.5, lineHeight: 1.42, margin: 0, color: C.sepia };
const serif: CSSProperties = { fontWeight: 800, lineHeight: 0.95, letterSpacing: "-0.02em", margin: 0, color: C.moss };

function Page({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div
      className={K}
      style={{
        width: 390,
        height,
        background: C.paper,
        backgroundImage:
          "linear-gradient(rgba(47,74,50,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(47,74,50,0.1) 1px, transparent 1px), linear-gradient(90deg, transparent 27px, rgba(166,60,43,0.45) 27px, rgba(166,60,43,0.45) 28.5px, transparent 28.5px)",
        backgroundSize: "13px 13px, 13px 13px, 100% 100%",
        color: C.moss,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {chrome}
      <div style={{ padding: chrome ? "12px 20px 20px 40px" : "22px 20px 20px 40px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0, position: "relative" }}>{children}</div>
    </div>
  );
}

/** Story chrome: inked dashes for progress and a hand-ringed pause mark. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 20px 0 40px" }}>
      <div style={{ display: "flex", gap: 4, flex: 1 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < at ? C.moss : "rgba(47,74,50,0.24)", position: "relative", overflow: "hidden", transform: `rotate(${i % 2 ? 1.5 : -1.5}deg)` }}>
            {i === at && <span style={{ position: "absolute", inset: 0, width: "58%", background: C.rust }} />}
          </span>
        ))}
      </div>
      <span role="img" aria-label="Pause" style={{ width: 27, height: 26, borderRadius: "48% 52% 50% 50%", border: `1.8px solid ${C.moss}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 4, background: C.paper }}>
        <i style={{ width: 2.5, height: 9, background: C.moss, borderRadius: 1 }} />
        <i style={{ width: 2.5, height: 9, background: C.moss, borderRadius: 1 }} />
      </span>
    </div>
  );
}

function PlateHead({ n, title }: { n: number; title: string }) {
  return (
    <p style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", margin: 0, paddingBottom: 7, borderBottom: `1.5px solid ${C.moss}`, display: "flex", justifyContent: "space-between", background: C.paper }}>
      <span>Plate {ROMAN[n] ?? n + 1}</span>
      <span style={{ color: C.rust }}>{title}</span>
    </p>
  );
}

/** A manila specimen tag on a string. */
function SpecimenTag({ children, tilt = -3, style }: { children: ReactNode; tilt?: number; style?: CSSProperties }) {
  return (
    <div style={{ transform: `rotate(${tilt}deg)`, ...style }}>
      <div className="v08-tag" style={{ position: "relative", background: C.manila, color: C.tagInk, padding: "12px 14px 13px 34px", clipPath: "polygon(16px 0, 100% 0, 100% 100%, 16px 100%, 0 calc(100% - 16px), 0 16px)", filter: "drop-shadow(0 2px 0 rgba(58,44,23,0.25))" }}>
        <i style={{ position: "absolute", left: 11, top: "50%", width: 10, height: 10, marginTop: -5, borderRadius: 5, background: C.paper, boxShadow: `inset 0 0 0 1.5px ${C.sepia}` }} />
        {children}
      </div>
    </div>
  );
}

/** Dot-leader line, as typed on a tag. */
function Leader({ name, value }: { name: string; value: string }) {
  return (
    <p style={{ display: "flex", alignItems: "baseline", gap: 6, fontSize: 15, lineHeight: 1.5, margin: 0, fontWeight: 700 }}>
      <span style={{ fontWeight: 400 }}>{name}</span>
      <span aria-hidden style={{ flex: 1, borderBottom: `1.5px dotted ${C.tagInk}`, transform: "translateY(-3px)" }} />
      <span>{value}</span>
    </p>
  );
}

/** Tally gates: four strokes and a strike. The first `first` strokes are moss, the rest rust. */
function Tally({ n, first, gate = 30, stroke = 2.2 }: { n: number; first: number; gate?: number; stroke?: number }) {
  const gates = Math.ceil(n / 5);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: `${gate * 0.2}px ${gate * 0.13}px` }} aria-hidden>
      {Array.from({ length: gates }, (_, g) => {
        const inGate = Math.min(5, n - g * 5);
        return (
          <svg key={g} viewBox="0 0 26 26" width={gate} height={gate} style={{ overflow: "visible" }}>
            {Array.from({ length: Math.min(4, inGate) }, (_, i) => {
              const lean = ((g * 7 + i * 3) % 5) - 2;
              return <line key={i} x1={4 + i * 6 + lean * 0.4} y1={2 + (i % 2)} x2={4 + i * 6 - lean * 0.4} y2={24 - ((g + i) % 2)} stroke={g * 5 + i < first ? C.moss : C.rust} strokeWidth={stroke} strokeLinecap="round" />;
            })}
            {inGate === 5 && <line x1={0} y1={20 - (g % 3)} x2={26} y2={5 + (g % 2)} stroke={g * 5 + 4 < first ? C.moss : C.rust} strokeWidth={stroke} strokeLinecap="round" />}
          </svg>
        );
      })}
    </div>
  );
}

/** The frond: one pair of leaves per month, January at the base, longer for busier months. */
function Frond({ c, width, height }: { c: Content; width: number; height: number }) {
  const mid = width / 2;
  const nodes = c.calendar.months.map((m, i) => {
    const t = (i + 0.9) / 12.6;
    return { m, x: mid + Math.sin(t * 2.4) * width * 0.07, y: height - 6 - t * (height - 26) };
  });
  const leaf = (x: number, y: number, dir: number, len: number) => {
    const tx = x + dir * len * 0.86;
    const ty = y - len * 0.5;
    const nx = -(ty - y) / len;
    const ny = (tx - x) / len;
    const mx = (x + tx) / 2;
    const my = (y + ty) / 2;
    const w = len * 0.26;
    return `M ${x} ${y} Q ${mx + nx * w} ${my + ny * w} ${tx} ${ty} Q ${mx - nx * w} ${my - ny * w} ${x} ${y} Z`;
  };
  const stem = `M ${mid} ${height} ${nodes.map((p) => `L ${p.x} ${p.y}`).join(" ")} L ${nodes[11].x + 2} ${nodes[11].y - 16}`;
  const reach = width / 2 - 6;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden style={{ overflow: "visible", flex: "none" }}>
      <path d={stem} fill="none" stroke={C.moss} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {nodes.map(({ m, x, y }) => {
        const len = Math.max(7, (m.trades / c.calendar.maxPerMonth) * reach);
        return (
          <g key={m.index} fill={m.busiest ? C.rust : C.moss} fillOpacity={m.busiest ? 1 : 0.86}>
            <path d={leaf(x, y, -1, len)} />
            <path d={leaf(x, y + 3, 1, len * 0.94)} />
          </g>
        );
      })}
    </svg>
  );
}

function Stamp({ children, tilt = -7 }: { children: ReactNode; tilt?: number }) {
  return (
    <span style={{ display: "inline-block", border: `2.5px solid ${C.rust}`, borderRadius: 4, color: C.rust, fontWeight: 700, fontSize: 13, letterSpacing: "0.16em", textTransform: "uppercase", padding: "6px 9px 4px", transform: `rotate(${tilt}deg)`, background: "rgba(243,238,220,0.7)" }}>
      {children}
    </span>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Page>
      <div style={{ position: "absolute", right: 6, top: 62, transform: "rotate(7deg)" }}>
        <Frond c={c} width={150} height={470} />
      </div>
      <PlateHead n={0} title={`Field notes, ${c.year}`} />
      <p className={D} style={{ ...serif, fontSize: 21, marginTop: 14, fontWeight: 700 }}>{c.app}</p>

      <h1 className={D} style={{ ...serif, fontSize: 76, fontWeight: 900, marginTop: 70, position: "relative" }}>
        Your
        <br />
        {c.year},
        <br />
        <i style={{ color: C.rust, fontWeight: 600 }}>
          as a
          <br />
          story.
        </i>
      </h1>
      <p style={{ ...note, fontSize: 16, marginTop: 26, maxWidth: 218, background: C.paper, position: "relative" }}>{c.landing.support}</p>

      <div style={{ marginTop: "auto", position: "relative" }}>
        <div style={{ position: "absolute", right: -2, top: -34, zIndex: 1 }}>
          <Stamp>Read-only</Stamp>
        </div>
        <div className={D} style={{ background: C.moss, color: C.paper, borderRadius: 6, padding: "19px 18px", fontSize: 21, fontWeight: 700, lineHeight: 1, display: "flex", justifyContent: "space-between" }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <p style={{ ...note, fontSize: 13.5, marginTop: 12, background: C.paper }}>{c.landing.trust}</p>
      </div>
    </Page>
  );
}

export function TradeCount({ c }: { c: Content }) {
  const { raw } = c.trades;
  return (
    <Page chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <PlateHead n={c.story.tradeCount} title="The count" />
      <p className={D} style={{ ...serif, fontSize: 30, fontStyle: "italic", fontWeight: 500, marginTop: 20 }}>You made</p>
      <p className={D} style={{ ...serif, fontSize: 178, fontWeight: 900, lineHeight: 0.84, marginTop: 4, marginLeft: -6, letterSpacing: "-0.04em" }}>{c.trades.total}</p>
      <p className={D} style={{ ...serif, fontSize: 60, fontWeight: 900, marginTop: 2 }}>
        {c.trades.unit}
        <span style={{ color: C.rust }}>.</span>
      </p>

      <div style={{ marginTop: 22 }}>
        <Tally n={raw.trades} first={raw.buys} gate={28} />
        <p style={{ ...note, fontSize: 13, marginTop: 10, background: C.paper, display: "inline-block" }}>
          Fig. 1. One stroke a trade: <b style={{ color: C.moss }}>green bought</b>, <b style={{ color: C.rust }}>rust sold</b>.
        </p>
      </div>

      <SpecimenTag tilt={-2} style={{ marginTop: "auto", marginRight: 26 }}>
        <Leader name="buys" value={c.trades.buys} />
        <Leader name="sells" value={c.trades.sells} />
        <Leader name="tickers traded" value={c.trades.tickers} />
      </SpecimenTag>
    </Page>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  return (
    <Page chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <PlateHead n={c.story.yearPicture} title="Sightings" />
      <h2 className={D} style={{ ...serif, fontSize: 43, fontWeight: 900, marginTop: 16 }}>
        You traded on <span style={{ color: C.rust }}>{calendar.tradingDays}</span> <i style={{ fontWeight: 500 }}>days.</i>
      </h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "13px 13px", marginTop: 18 }}>
        {calendar.months.map((m) => (
          <div key={m.index}>
            <p className={D} style={{ fontSize: 15, lineHeight: 1, fontWeight: 700, fontStyle: "italic", margin: 0, color: m.busiest ? C.rust : C.moss, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={{ background: C.paper }}>{m.long}</span>
              <span className={K} style={{ fontSize: 11.5, fontStyle: "normal", background: C.paper }}>{m.trades}</span>
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginTop: 5 }}>
              {Array.from({ length: m.lead }, (_, i) => (
                <span key={`l${i}`} />
              ))}
              {m.days.map((n, d) => (
                <span key={d} style={{ aspectRatio: "1", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <i style={{ display: "block", width: n ? "100%" : 3, height: n ? "100%" : 3, borderRadius: n ? "50% 50% 50% 8%" : "50%", transform: n ? `rotate(${(d * 37) % 90}deg)` : "none", background: n ? (m.busiest ? C.rust : C.moss) : "rgba(47,74,50,0.45)", opacity: n ? 0.7 + 0.3 * Math.min(1, n / 3) : 1 }} />
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "auto", display: "flex", gap: 10 }}>
        <SpecimenTag tilt={-2.5} style={{ flex: 1.1 }}>
          <p style={{ fontSize: 11.5, letterSpacing: "0.08em", textTransform: "uppercase", margin: 0 }}>Busiest month</p>
          <p className={D} style={{ fontSize: 28, lineHeight: 1.05, fontWeight: 800, margin: "3px 0 0", color: C.tagRust }}>{calendar.busiestMonth.name}</p>
          <p style={{ fontSize: 14, margin: "2px 0 0", fontWeight: 700 }}>{calendar.busiestMonth.trades} trades</p>
        </SpecimenTag>
        <SpecimenTag tilt={2} style={{ flex: 1 }}>
          <p style={{ fontSize: 11.5, letterSpacing: "0.08em", textTransform: "uppercase", margin: 0 }}>Busiest day</p>
          <p className={D} style={{ fontSize: 28, lineHeight: 1.05, fontWeight: 800, margin: "3px 0 0" }}>{calendar.busiestDay.label}</p>
          <p style={{ fontSize: 14, margin: "2px 0 0", fontWeight: 700 }}>{calendar.busiestDay.trades} trades</p>
        </SpecimenTag>
      </div>
    </Page>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  const n = Math.max(0, Number(nov5.count) || 0);
  return (
    <Page chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <PlateHead n={c.story.nov5} title={`${nov5.date}, in a storm`} />
      <p style={{ ...note, fontSize: 13, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: C.rust, marginTop: 14, background: C.paper, alignSelf: "flex-start" }}>
        {nov5.date} · {nov5.title}
      </p>
      <p className={D} style={{ ...serif, fontSize: 30, fontStyle: "italic", fontWeight: 500, marginTop: 14 }}>On {nov5.date}, you made</p>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: 4 }}>
        <p className={D} style={{ ...serif, fontSize: 232, fontWeight: 900, lineHeight: 0.8, color: C.rust, marginLeft: -6 }}>{nov5.count}</p>
        <div style={{ paddingBottom: 8 }}>
          <Tally n={n} first={n} gate={62} stroke={2.6} />
          <p className={D} style={{ ...serif, fontSize: 64, fontWeight: 900, marginTop: 8 }}>{nov5.verb}.</p>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 24 }}>
        {nov5.tickers.map((t, i) => (
          <span key={t} style={{ flex: 1, textAlign: "center", background: C.paper, border: `1.5px solid ${C.moss}`, borderRadius: 3, padding: "9px 0 6px", fontSize: 18, fontWeight: 700, letterSpacing: "0.08em", transform: `rotate(${[-2, 1.5, -1][i % 3]}deg)`, boxShadow: `2px 2px 0 ${C.moss}` }}>
            {t}
          </span>
        ))}
      </div>
      <p style={{ ...note, fontSize: 15.5, marginTop: 18, background: C.paper }}>
        <b style={{ color: C.moss }}>Conditions.</b> {nov5.fact}
      </p>

      <SpecimenTag tilt={-2} style={{ marginTop: "auto", marginRight: 18 }}>
        <p style={{ fontSize: 14.5, lineHeight: 1.3, margin: 0 }}>{nov5.said}</p>
        <p className={D} style={{ fontSize: 26, lineHeight: 1.05, fontWeight: 800, margin: "4px 0 0", color: C.tagRust }}>{nov5.did}</p>
      </SpecimenTag>
    </Page>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Page chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <div style={{ position: "absolute", right: 0, top: 40, transform: "rotate(8deg)" }}>
        <Frond c={c} width={104} height={236} />
      </div>
      <PlateHead n={c.story.finale} title="The specimen" />
      <p style={{ ...note, fontSize: 13, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", marginTop: 16, background: C.paper, alignSelf: "flex-start" }}>Your archetype · your {c.year}</p>
      <h2 className={D} style={{ ...serif, fontSize: 78, fontWeight: 900, marginTop: 14, position: "relative" }}>
        {finale.words.map((w, i) => (
          <span key={i} style={{ display: "block" }}>
            {w}
          </span>
        ))}
      </h2>
      <p className={D} style={{ fontSize: 25, lineHeight: 1.1, fontStyle: "italic", fontWeight: 500, color: C.rust, margin: "12px 0 0" }}>{BINOMIAL[finale.id]}</p>

      <p style={{ ...note, fontSize: 16.5, lineHeight: 1.44, color: C.moss, marginTop: 22, background: C.paper, position: "relative" }}>
        <b>Field notes.</b> {finale.roast}
      </p>

      <SpecimenTag tilt={-2} style={{ marginTop: "auto", marginRight: 30 }}>
        {finale.stats.map((s) => (
          <Leader key={s.label} name={s.label.toLowerCase()} value={s.value} />
        ))}
      </SpecimenTag>
    </Page>
  );
}

export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Page height={693}>
      <div style={{ position: "absolute", right: 0, top: 40, transform: "rotate(8deg)" }}>
        <Frond c={c} width={96} height={176} />
      </div>
      <PlateHead n={c.story.finale} title={`${c.app}, ${c.year}`} />
      <h2 className={D} style={{ ...serif, fontSize: 70, fontWeight: 900, marginTop: 22, position: "relative" }}>
        {card.words.map((w, i) => (
          <span key={i} style={{ display: "block" }}>
            {w}
          </span>
        ))}
      </h2>
      <p className={D} style={{ fontSize: 22, lineHeight: 1.1, fontStyle: "italic", fontWeight: 500, color: C.rust, margin: "10px 0 0" }}>{BINOMIAL[c.finale.id]}</p>

      <p style={{ ...note, fontSize: 14, lineHeight: 1.42, color: C.moss, marginTop: 16, background: C.paper, position: "relative" }}>
        <b>Field notes.</b> {card.roast}
      </p>

      <div style={{ marginTop: "auto" }}>
        <SpecimenTag tilt={-1.5} style={{ marginRight: 14 }}>
          <Leader name="trades" value={card.trades} />
          <Leader name="top three" value={card.tickers.join(" ")} />
          <Leader name="busiest month" value={card.busiestMonth} />
        </SpecimenTag>
        <p style={{ fontSize: 13, fontWeight: 700, display: "flex", justifyContent: "space-between", margin: "14px 0 0", background: C.paper }}>
          <span style={{ color: C.sepia, fontWeight: 400 }}>Make yours</span>
          <span>{card.address}</span>
        </p>
      </div>
    </Page>
  );
}
