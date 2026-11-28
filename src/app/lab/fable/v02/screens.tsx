import type { CSSProperties, ReactNode } from "react";
import type { Content } from "./content";
import { display, mono } from "./fonts";
import "./v02.css";

/**
 * v02 Departure Board. A station split-flap board: a bottle-green housing,
 * ivory flaps with black glyphs, and signal-orange flaps for what matters.
 * Signature: every headline sits on flap tiles, one character each, and the
 * tiles flip into place (still when motion is reduced).
 */
const C = {
  board: "#10231D",
  rail: "#17332A",
  line: "#2C4A3F",
  text: "#EEE8D5",
  dim: "#9DB3A7",
  hot: "#FF6B3D",
  ink: "#14110D",
} as const;

const D = display.className;
const M = mono.className;
const INNER = 354;

const tag: CSSProperties = { fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", lineHeight: 1, margin: 0 };

/** A run of flap tiles. `h` is the tile height; width follows unless `fit` asks for a row that fills the board. */
function Flaps({ text, h, color = C.text, gap = 2, max = INNER, delay = 0 }: { text: string; h: number; color?: string; gap?: number; max?: number; delay?: number }) {
  const chars = Array.from(text.toUpperCase());
  const natural = Math.round(h * 0.62);
  const w = Math.min(natural, Math.floor((max - gap * (chars.length - 1)) / chars.length));
  return (
    <span role="img" aria-label={text} style={{ display: "flex", gap }}>
      {chars.map((ch, i) => (
        <span key={i} aria-hidden className={`v02-tile ${h < 50 ? "v02-small " : ""}${D}`} style={{ width: w, height: h, fontSize: Math.min(h * 0.84, w * 1.5), color: C.ink, "--v02-tile": color, animationDelay: `${delay + i * 45}ms` } as CSSProperties}>
          {ch === " " ? "" : ch}
        </span>
      ))}
    </span>
  );
}

function Lamp({ on = true, blink }: { on?: boolean; blink?: boolean }) {
  return <i className={blink ? "v02-lamp" : undefined} style={{ display: "block", width: 8, height: 8, borderRadius: 4, background: on ? C.hot : C.line, boxShadow: on ? `0 0 8px ${C.hot}` : "none", flex: "none" }} />;
}

/** Story chrome: one indicator lamp bar per slide, and a pause key. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px 0" }}>
      <div style={{ display: "flex", gap: 3, flex: 1 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 6, borderRadius: 1.5, background: i < at ? C.text : C.line, position: "relative", overflow: "hidden" }}>
            {i === at && <span style={{ position: "absolute", inset: 0, width: "58%", background: C.hot }} />}
          </span>
        ))}
      </div>
      <span role="img" aria-label="Pause" style={{ width: 28, height: 24, borderRadius: 3, background: C.hot, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
        <i style={{ width: 3.5, height: 10, background: C.board }} />
        <i style={{ width: 3.5, height: 10, background: C.board }} />
      </span>
    </div>
  );
}

function Board({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div
      className={M}
      style={{
        width: 390,
        height,
        background: C.board,
        color: C.text,
        backgroundImage: "linear-gradient(rgba(238,232,213,0.035) 1px, transparent 1px)",
        backgroundSize: "100% 4px",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {chrome}
      <div style={{ padding: chrome ? "14px 18px 20px" : "20px 18px 20px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>{children}</div>
    </div>
  );
}

/** The header rail on every board: section left, a lit lamp, the year right. */
function Rail({ left, right }: { left: string; right: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: C.rail, borderTop: `2px solid ${C.hot}`, padding: "9px 10px", margin: "0 -4px" }}>
      <p style={{ ...tag, color: C.hot, display: "flex", alignItems: "center", gap: 8 }}>
        <Lamp blink />
        {left}
      </p>
      <p style={{ ...tag, color: C.dim }}>{right}</p>
    </div>
  );
}

/** One board line: a label column and tiles flushed right. */
function Row({ name, value, color, h = 34 }: { name: string; value: string; color?: string; h?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: `1px solid ${C.line}` }}>
      <p style={{ ...tag, fontSize: 11.5, color: C.dim }}>{name}</p>
      <Flaps text={value} h={h} color={color} max={220} />
    </div>
  );
}

export function Landing({ c }: { c: Content }) {
  const lines = c.landing.headline.replace(", ", ",|").replace(" a ", " a|").split("|");
  return (
    <Board>
      <Rail left="Departures" right={`Platform ${c.year}`} />
      <div style={{ marginTop: 16 }}>
        <Flaps text={c.app} h={30} color={C.hot} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 44 }}>
        {lines.map((line, i) => (
          <Flaps key={line} text={line.padEnd(10, " ")} h={70} delay={200 + i * 180} />
        ))}
      </div>

      <p style={{ fontSize: 15.5, lineHeight: 1.5, margin: "26px 0 0", color: C.text }}>{c.landing.support}</p>

      <div style={{ marginTop: "auto" }}>
        <div style={{ borderTop: `1px solid ${C.line}`, marginBottom: 18 }}>
          {[
            ["S.03", "The count", "On time"],
            ["S.04", "The calendar", "On time"],
            ["S.09", "Nov 5", "Bumpy"],
          ].map(([slot, what, status]) => (
            <div key={slot} style={{ display: "grid", gridTemplateColumns: "52px 1fr auto", alignItems: "center", padding: "9px 0", borderBottom: `1px solid ${C.line}` }}>
              <p style={{ ...tag, color: C.dim }}>{slot}</p>
              <p className={D} style={{ fontSize: 21, lineHeight: 1, fontWeight: 600, margin: 0, textTransform: "uppercase", letterSpacing: "0.04em" }}>{what}</p>
              <p style={{ ...tag, color: C.hot, display: "flex", alignItems: "center", gap: 7 }}>
                {status}
                <Lamp />
              </p>
            </div>
          ))}
        </div>
        <div className={D} style={{ background: C.hot, color: C.board, borderRadius: 4, padding: "17px 16px", fontSize: 25, lineHeight: 1, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", display: "flex", justifyContent: "space-between" }}>
          <span>{c.landing.cta}</span>
          <span>→</span>
        </div>
        <p style={{ fontSize: 12.5, lineHeight: 1.5, margin: "12px 0 0", color: C.dim }}>{c.landing.trust}</p>
      </div>
    </Board>
  );
}

export function TradeCount({ c }: { c: Content }) {
  return (
    <Board chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <Rail left={`Trades · your ${c.year}`} right={`S.${String(c.story.tradeCount + 1).padStart(2, "0")}`} />
      <div style={{ marginTop: 34 }}>
        <Flaps text="You made" h={46} />
      </div>
      <div style={{ marginTop: 8 }}>
        <Flaps text={c.trades.total} h={236} color={C.hot} gap={5} delay={250} />
      </div>
      <div style={{ marginTop: 8 }}>
        <Flaps text={`${c.trades.unit}.`} h={72} delay={500} />
      </div>

      <div style={{ marginTop: "auto", borderTop: `1px solid ${C.line}` }}>
        <Row name="Buys" value={c.trades.buys} h={46} color={C.hot} />
        <Row name="Sells" value={c.trades.sells} h={46} />
        <Row name="Tickers traded" value={c.trades.tickers} h={46} />
        <p style={{ ...tag, color: C.dim, marginTop: 12, display: "flex", justifyContent: "space-between" }}>
          <span>Buys {c.trades.buyPct}%</span>
          <span>Sells {100 - c.trades.buyPct}%</span>
        </p>
        <div style={{ display: "flex", gap: 2, marginTop: 7 }}>
          {Array.from({ length: 30 }, (_, i) => (
            <span key={i} style={{ flex: 1, height: 12, borderRadius: 1.5, background: i < Math.round((c.trades.buyPct / 100) * 30) ? C.hot : C.text }} />
          ))}
        </div>
      </div>
    </Board>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  return (
    <Board chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <Rail left={`Trade days · your ${c.year}`} right={`S.${String(c.story.yearPicture + 1).padStart(2, "0")}`} />
      <div style={{ marginTop: 22 }}>
        <Flaps text="You traded on" h={36} />
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
        <Flaps text={calendar.tradingDays} h={78} color={C.hot} gap={3} delay={200} max={110} />
        <Flaps text="days." h={78} gap={3} delay={350} max={230} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px 12px", marginTop: 24 }}>
        {calendar.months.map((m) => (
          <div key={m.index}>
            <p style={{ ...tag, fontSize: 10, display: "flex", justifyContent: "space-between", color: m.busiest ? C.hot : C.dim, borderBottom: `1px solid ${m.busiest ? C.hot : C.line}`, paddingBottom: 5 }}>
              <span>{m.short}</span>
              <span>{String(m.trades).padStart(2, "0")}</span>
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginTop: 6 }}>
              {Array.from({ length: m.lead }, (_, i) => (
                <span key={`l${i}`} />
              ))}
              {m.days.map((n, d) => (
                <span key={d} style={{ aspectRatio: "0.6", borderRadius: 1.5, background: n ? (n >= calendar.maxPerDay ? C.text : C.hot) : "#1D3D32", opacity: n ? 0.55 + 0.45 * Math.min(1, n / 3) : 1 }} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "auto", borderTop: `1px solid ${C.line}` }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderBottom: `1px solid ${C.line}` }}>
          <div>
            <p style={{ ...tag, color: C.dim }}>Busiest month</p>
            <p style={{ ...tag, color: C.hot, marginTop: 7 }}>{calendar.busiestMonth.trades} trades</p>
          </div>
          <Flaps text={calendar.busiestMonth.name} h={44} color={C.hot} max={230} />
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderBottom: `1px solid ${C.line}` }}>
          <div>
            <p style={{ ...tag, color: C.dim }}>Busiest day</p>
            <p style={{ ...tag, color: C.text, marginTop: 7 }}>{calendar.busiestDay.trades} trades</p>
          </div>
          <Flaps text={calendar.busiestDay.label} h={44} max={230} />
        </div>
      </div>
    </Board>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  return (
    <Board chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <Rail left={`${nov5.date} · ${nov5.title}`} right={`S.${String(c.story.nov5 + 1).padStart(2, "0")}`} />
      <div style={{ marginTop: 26 }}>
        <Flaps text={`On ${nov5.date}, you made`} h={36} />
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 12, marginTop: 8 }}>
        <Flaps text={nov5.count} h={210} color={C.hot} delay={200} max={170} />
        <Flaps text={`${nov5.verb}.`} h={84} gap={3} delay={400} max={200} />
      </div>

      <div style={{ marginTop: 22, borderTop: `1px solid ${C.line}` }}>
        {nov5.tickers.map((t, i) => (
          <div key={t} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: `1px solid ${C.line}` }}>
            <p style={{ ...tag, color: C.dim }}>Gate {String(i + 1).padStart(2, "0")}</p>
            <Flaps text={t.padEnd(5, " ")} h={36} delay={500 + i * 120} />
            <p style={{ ...tag, color: C.hot, display: "flex", alignItems: "center", gap: 7 }}>
              Traded
              <Lamp />
            </p>
          </div>
        ))}
      </div>

      <p style={{ fontSize: 14, lineHeight: 1.5, margin: "16px 0 0", color: C.dim }}>{nov5.fact}</p>

      <div style={{ marginTop: "auto", background: C.rail, borderLeft: `4px solid ${C.hot}`, padding: "13px 14px 14px" }}>
        <p style={{ ...tag, color: C.hot }}>Remarks · from your quiz</p>
        <p style={{ fontSize: 14.5, lineHeight: 1.4, margin: "10px 0 0", color: C.dim }}>{nov5.said}</p>
        <p className={D} style={{ fontSize: 30, lineHeight: 1.05, fontWeight: 700, margin: "4px 0 0", textTransform: "uppercase", letterSpacing: "0.03em" }}>{nov5.did}</p>
      </div>
    </Board>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Board chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <Rail left={`Your archetype · your ${c.year}`} right="Arrived" />
      <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 24 }}>
        {finale.words.map((w, i) => (
          <Flaps key={i} text={w} h={94} gap={3} color={i === finale.words.length - 1 ? C.hot : C.text} delay={i * 220} />
        ))}
      </div>

      <p style={{ fontSize: 16.5, lineHeight: 1.5, margin: "26px 0 0", paddingLeft: 12, borderLeft: `2px solid ${C.hot}` }}>{finale.roast}</p>

      <div style={{ marginTop: "auto", borderTop: `1px solid ${C.line}` }}>
        {finale.stats.map((st, i) => (
          <Row key={st.label} name={st.label} value={st.value} h={40} color={i === 0 ? C.hot : C.text} />
        ))}
      </div>
    </Board>
  );
}

export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Board height={693}>
      <Rail left={`My ${c.year} archetype`} right={c.app} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 18 }}>
        {card.words.map((w, i) => (
          <Flaps key={i} text={w} h={78} gap={3} color={i === card.words.length - 1 ? C.hot : C.text} delay={i * 220} />
        ))}
      </div>

      <p style={{ fontSize: 14.5, lineHeight: 1.5, margin: "20px 0 0", paddingLeft: 12, borderLeft: `2px solid ${C.hot}` }}>{card.roast}</p>

      <div style={{ marginTop: "auto", borderTop: `1px solid ${C.line}` }}>
        <Row name="Trades" value={card.trades} h={36} color={C.hot} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: `1px solid ${C.line}` }}>
          <p style={{ ...tag, fontSize: 11.5, color: C.dim }}>Top three</p>
          <span style={{ display: "flex", gap: 8 }}>
            {card.tickers.map((t) => (
              <Flaps key={t} text={t} h={30} max={80} />
            ))}
          </span>
        </div>
        <Row name="Busiest month" value={card.busiestMonth} h={36} />
        <p style={{ ...tag, display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 13 }}>
          <span style={{ color: C.dim }}>Make yours</span>
          <span style={{ color: C.hot, textTransform: "none", letterSpacing: "0.06em", fontSize: 12.5 }}>{card.address}</span>
        </p>
      </div>
    </Board>
  );
}
