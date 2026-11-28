import type { CSSProperties, ReactNode } from "react";
import type { Content } from "./content";
import { display, text } from "./fonts";
import "./v05.css";

/**
 * v05 Hazard Label. Safety-sign yellow, black, white and danger red. Loud.
 * Signature: hazard tape top and bottom of every screen, and every fact
 * issued as a safety label with a signal word, a pictogram and a ruled panel.
 */
const C = {
  yellow: "#FFD500",
  black: "#0E0E0E",
  white: "#FFFFFF",
  red: "#C81E1E",
} as const;

const D = display.className;
const T = text.className;
const BORDER = `4px solid ${C.black}`;

/** Largest size at which the longest word fits `width`; heavy stencil caps run about half an em wide. */
const fit = (words: string[], width: number, max: number) => Math.min(max, Math.floor(width / (Math.max(...words.map((w) => w.length)) * 0.5)));

const stencil: CSSProperties = { fontWeight: 900, textTransform: "uppercase", lineHeight: 0.9, margin: 0, letterSpacing: "0.005em" };
const small: CSSProperties = { fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", lineHeight: 1.1, margin: 0 };

function Tape({ height = 22 }: { height?: number }) {
  return <div className="v05-tape" style={{ height, flex: "none" }} />;
}

/** The warning triangle. `mark` is the glyph inside it. */
function Tri({ size, mark = "!", fill = C.yellow }: { size: number; mark?: string; fill?: string }) {
  return (
    <svg viewBox="0 0 100 90" width={size} height={size * 0.9} aria-hidden style={{ flex: "none" }}>
      <path d="M50 6 L95 84 L5 84 Z" fill={fill} stroke={C.black} strokeWidth="8" strokeLinejoin="round" />
      <text x="50" y="74" textAnchor="middle" className={D} fontSize="58" fontWeight="900" fill={C.black}>
        {mark}
      </text>
    </svg>
  );
}

/** Signal-word header: DANGER on red, WARNING on black, CAUTION on yellow, NOTICE on white. */
function Signal({ word, note }: { word: "Danger" | "Warning" | "Caution" | "Notice"; note?: string }) {
  const style = {
    Danger: { background: C.red, color: C.white },
    Warning: { background: C.black, color: C.yellow },
    Caution: { background: C.yellow, color: C.black },
    Notice: { background: C.white, color: C.black },
  }[word];
  return (
    <div style={{ ...style, display: "flex", alignItems: "center", gap: 10, padding: "7px 12px 6px", borderBottom: BORDER }}>
      {word !== "Notice" && <Tri size={30} fill={word === "Caution" ? C.white : C.yellow} />}
      <p className={D} style={{ ...stencil, fontSize: 36, lineHeight: 1, letterSpacing: "0.04em" }}>{word}</p>
      {note && <p style={{ ...small, fontSize: 10.5, marginLeft: "auto", textAlign: "right", maxWidth: 150 }}>{note}</p>}
    </div>
  );
}

function Label({ word, note, children, fill = C.white, pad = "12px 14px 14px" }: { word: Parameters<typeof Signal>[0]["word"]; note?: string; children: ReactNode; fill?: string; pad?: string }) {
  return (
    <div style={{ border: BORDER, borderRadius: 12, overflow: "hidden", background: fill }}>
      <Signal word={word} note={note} />
      <div style={{ padding: pad }}>{children}</div>
    </div>
  );
}

function Sign({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div className={T} style={{ width: 390, height, background: C.yellow, color: C.black, display: "flex", flexDirection: "column" }}>
      <Tape />
      {chrome}
      <div style={{ padding: chrome ? "12px 16px 16px" : "18px 16px 16px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>{children}</div>
      <Tape />
    </div>
  );
}

/** Story chrome: solid black bars, the live one filling in red, and a black pause plate. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px 0" }}>
      <div style={{ display: "flex", gap: 3, flex: 1 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 7, background: i < at ? C.black : "rgba(14,14,14,0.22)", position: "relative" }}>
            {i === at && <span style={{ position: "absolute", inset: 0, width: "58%", background: C.red }} />}
          </span>
        ))}
      </div>
      <span role="img" aria-label="Pause" style={{ width: 30, height: 26, background: C.black, borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
        <i style={{ width: 4, height: 11, background: C.yellow }} />
        <i style={{ width: 4, height: 11, background: C.yellow }} />
      </span>
    </div>
  );
}

function Plate({ name, value, invert, flex = 1, size = 58 }: { name: string; value: string; invert?: boolean; flex?: number; size?: number }) {
  return (
    <div style={{ flex, border: BORDER, borderRadius: 10, background: invert ? C.black : C.white, color: invert ? C.yellow : C.black, padding: "9px 10px 8px", minWidth: 0 }}>
      <p style={{ ...small, fontSize: 10.5 }}>{name}</p>
      <p className={D} style={{ ...stencil, fontSize: size, marginTop: 6, whiteSpace: "nowrap" }}>{value}</p>
    </div>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Sign>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <p style={small}>{c.app}</p>
        <p style={{ ...small, background: C.black, color: C.yellow, padding: "5px 8px" }}>Form {c.year}</p>
      </div>

      <div style={{ position: "relative", marginTop: 26 }}>
        <h1 className={D} style={{ ...stencil, fontSize: 100 }}>
          Your
          <br />
          {c.year},
          <br />
          as a
          <br />
          story.
        </h1>
        <div style={{ position: "absolute", right: 0, top: 2 }}>
          <Tri size={104} />
        </div>
      </div>
      <p style={{ fontSize: 19, lineHeight: 1.3, fontWeight: 500, margin: "18px 0 0" }}>{c.landing.support}</p>

      <div style={{ marginTop: "auto" }}>
        <div className={D} style={{ ...stencil, background: C.black, color: C.yellow, borderRadius: 12, padding: "20px 16px 17px", fontSize: 25.5, lineHeight: 1, whiteSpace: "nowrap", display: "flex", justifyContent: "space-between", alignItems: "center", letterSpacing: "0.02em" }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <div style={{ marginTop: 12 }}>
          <Label word="Notice" pad="10px 14px 12px">
            <p style={{ fontSize: 15.5, lineHeight: 1.35, fontWeight: 500, margin: 0 }}>{c.landing.trust}</p>
          </Label>
        </div>
      </div>
    </Sign>
  );
}

export function TradeCount({ c }: { c: Content }) {
  return (
    <Sign chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <Label word="Warning" note={`Trades · your ${c.year}`} fill={C.yellow} pad="14px 14px 6px">
        <p className={D} style={{ ...stencil, fontSize: 52 }}>You made</p>
        <p className={D} style={{ ...stencil, fontSize: 216, lineHeight: 0.84, margin: "10px 0 0 -3px" }}>{c.trades.total}</p>
        <p className={D} style={{ ...stencil, fontSize: 88, marginTop: 8 }}>{c.trades.unit}.</p>
      </Label>

      <div style={{ marginTop: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <p style={small}>Buys {c.trades.buyPct}%</p>
          <p style={small}>Sells {100 - c.trades.buyPct}%</p>
        </div>
        <div style={{ display: "flex", height: 24, border: BORDER, borderRadius: 6, overflow: "hidden", background: C.white }}>
          <span style={{ width: `${c.trades.buyPct}%`, background: C.black }} />
          <span style={{ flex: 1, backgroundImage: `repeating-linear-gradient(-45deg, ${C.black} 0 4px, ${C.white} 4px 9px)` }} />
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <Plate name="Buys" value={c.trades.buys} invert />
          <Plate name="Sells" value={c.trades.sells} />
          <Plate name="Tickers" value={c.trades.tickers} />
        </div>
      </div>
    </Sign>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  return (
    <Sign chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <p className={D} style={{ ...stencil, fontSize: 58, lineHeight: 1 }}>
        You traded on <span style={{ background: C.black, color: C.yellow, padding: "0 8px" }}>{calendar.tradingDays}</span> days.
      </p>

      <div style={{ marginTop: 14 }}>
        <Label word="Caution" note={`Trade days · your ${c.year}`} pad="12px 12px 12px">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "14px 12px" }}>
            {calendar.months.map((m) => (
              <div key={m.index}>
                <p style={{ ...small, fontSize: 10.5, display: "flex", justifyContent: "space-between", color: m.busiest ? C.white : C.black, background: m.busiest ? C.red : "transparent", padding: m.busiest ? "3px 4px" : "3px 0" }}>
                  <span>{m.short}</span>
                  <span>{m.trades}</span>
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginTop: 5 }}>
                  {Array.from({ length: m.lead }, (_, i) => (
                    <span key={`l${i}`} />
                  ))}
                  {m.days.map((n, d) => (
                    <i key={d} style={{ aspectRatio: "0.74", background: n ? (m.busiest ? C.red : C.black) : "transparent", boxShadow: n ? "none" : "inset 0 0 0 1px rgba(14,14,14,0.3)" }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Label>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
        <div style={{ flex: 1, border: BORDER, borderRadius: 10, background: C.red, color: C.white, padding: "9px 10px 8px" }}>
          <p style={{ ...small, fontSize: 10.5 }}>Busiest month</p>
          <p className={D} style={{ ...stencil, fontSize: 50, marginTop: 6, whiteSpace: "nowrap" }}>{calendar.busiestMonth.name}</p>
          <p style={{ ...small, marginTop: 6 }}>{calendar.busiestMonth.trades} trades</p>
        </div>
        <div style={{ flex: 1, border: BORDER, borderRadius: 10, background: C.white, padding: "9px 10px 8px" }}>
          <p style={{ ...small, fontSize: 10.5 }}>Busiest day</p>
          <p className={D} style={{ ...stencil, fontSize: 50, marginTop: 6, whiteSpace: "nowrap" }}>{calendar.busiestDay.label}</p>
          <p style={{ ...small, marginTop: 6 }}>{calendar.busiestDay.trades} trades</p>
        </div>
      </div>
    </Sign>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  return (
    <Sign chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <Label word="Danger" note={`${nov5.date} · ${nov5.title}`} fill={C.yellow} pad="14px 14px 12px">
        <p className={D} style={{ ...stencil, fontSize: 37, whiteSpace: "nowrap" }}>On {nov5.date}, you made</p>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 12, marginTop: 8 }}>
          <p className={D} style={{ ...stencil, fontSize: 236, lineHeight: 0.82, color: C.red, marginLeft: -2 }}>{nov5.count}</p>
          <div style={{ paddingBottom: 4 }}>
            <Tri size={84} mark="↓" />
            <p className={D} style={{ ...stencil, fontSize: 78, marginTop: 10 }}>{nov5.verb}.</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          {nov5.tickers.map((t) => (
            <span key={t} className={D} style={{ ...stencil, flex: 1, textAlign: "center", fontSize: 34, lineHeight: 1, background: C.black, color: C.yellow, borderRadius: 6, padding: "9px 0 7px", letterSpacing: "0.05em" }}>
              {t}
            </span>
          ))}
        </div>
      </Label>

      <p style={{ fontSize: 17, lineHeight: 1.32, fontWeight: 600, margin: "14px 2px 0" }}>{nov5.fact}</p>

      <div style={{ marginTop: "auto" }}>
        <Label word="Notice" note="From your quiz" pad="10px 14px 12px">
          <p style={{ fontSize: 16, lineHeight: 1.3, fontWeight: 500, margin: 0 }}>{nov5.said}</p>
          <p className={D} style={{ ...stencil, fontSize: 38, lineHeight: 0.95, marginTop: 6 }}>{nov5.did}</p>
        </Label>
      </div>
    </Sign>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Sign chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <Label word="Warning" note={`Your archetype · your ${c.year}`} fill={C.yellow} pad="16px 14px 14px">
        <h2 className={D} style={{ ...stencil, fontSize: fit(finale.words, 314, 124), lineHeight: 0.94 }}>
          {finale.words.map((w, i) => (
            <span key={i} style={{ display: "block" }}>
              {i === finale.words.length - 1 ? <span style={{ display: "inline-block", background: C.black, color: C.yellow, padding: "6px 8px 0", margin: "6px 0 0 -8px", lineHeight: 0.9 }}>{w}</span> : w}
            </span>
          ))}
        </h2>
      </Label>

      <div style={{ marginTop: 12 }}>
        <Label word="Notice" pad="12px 14px 14px">
          <p style={{ fontSize: 17.5, lineHeight: 1.34, fontWeight: 500, margin: 0 }}>{finale.roast}</p>
        </Label>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
        {finale.stats.map((s, i) => (
          <Plate key={s.label} name={s.label} value={s.value} invert={i === 0} flex={i === 1 ? 1.25 : 1} size={46} />
        ))}
      </div>
    </Sign>
  );
}

export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Sign height={693}>
      <Label word="Warning" note={`${c.app} · my ${c.year}`} fill={C.yellow} pad="12px 14px 12px">
        <h2 className={D} style={{ ...stencil, fontSize: fit(card.words, 314, 98), lineHeight: 0.94 }}>
          {card.words.map((w, i) => (
            <span key={i} style={{ display: "block" }}>
              {i === card.words.length - 1 ? <span style={{ display: "inline-block", background: C.black, color: C.yellow, padding: "6px 8px 0", margin: "6px 0 0 -8px", lineHeight: 0.9 }}>{w}</span> : w}
            </span>
          ))}
        </h2>
        <p style={{ fontSize: 15, lineHeight: 1.33, fontWeight: 600, margin: "16px 0 0" }}>{card.roast}</p>
      </Label>

      <div style={{ marginTop: "auto" }}>
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ flex: "0 0 104px", border: BORDER, borderRadius: 10, background: C.black, color: C.yellow, padding: "8px 10px 7px" }}>
            <p style={{ ...small, fontSize: 10.5 }}>Trades</p>
            <p className={D} style={{ ...stencil, fontSize: 56, marginTop: 5 }}>{card.trades}</p>
          </div>
          <div style={{ flex: 1, border: BORDER, borderRadius: 10, background: C.red, color: C.white, padding: "8px 10px 7px" }}>
            <p style={{ ...small, fontSize: 10.5 }}>Busiest month</p>
            <p className={D} style={{ ...stencil, fontSize: 56, marginTop: 5 }}>{card.busiestMonth}</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "stretch" }}>
          {card.tickers.map((t, i) => (
            <span key={t} className={D} style={{ ...stencil, flex: 1, textAlign: "center", fontSize: 30, lineHeight: 1, background: C.white, border: BORDER, borderRadius: 8, padding: "8px 0 6px", letterSpacing: "0.05em" }}>
              <span style={{ fontSize: 15, verticalAlign: "top", marginRight: 4 }}>{i + 1}</span>
              {t}
            </span>
          ))}
        </div>
        <p style={{ ...small, display: "flex", justifyContent: "space-between", marginTop: 10 }}>
          <span>Make yours</span>
          <span style={{ textTransform: "none", letterSpacing: "0.04em", fontSize: 13 }}>{card.address}</span>
        </p>
      </div>
    </Sign>
  );
}
