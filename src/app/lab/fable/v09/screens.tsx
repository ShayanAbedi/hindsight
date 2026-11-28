import type { CSSProperties, ReactNode } from "react";
import type { Content } from "./content";
import { display, mono } from "./fonts";
import "./v09.css";

/**
 * v09 Working Drawing. Blueprint blue, white linework, chalk yellow for the
 * notable. Signature: every number is dimensioned like a part (extension
 * lines, arrows, a measured label), numerals are hatch-filled outlines, and
 * each sheet closes with a title block.
 */
const C = {
  blue: "#123F8F",
  line: "#EAF1FF",
  soft: "#A9C8FF",
  chalk: "#FFE066",
} as const;

const D = display.className;
const M = mono.className;
const RULE = `1.5px solid ${C.line}`;

const anno: CSSProperties = { fontSize: 11, lineHeight: 1.2, letterSpacing: "0.1em", textTransform: "uppercase", margin: 0 };
const title: CSSProperties = { fontWeight: 800, textTransform: "uppercase", lineHeight: 0.9, margin: 0, letterSpacing: "0.01em" };

/** Largest size at which the longest word fits `width`; these caps run about half an em wide. */
const fit = (words: string[], width: number, max: number) => Math.min(max, Math.floor(width / (Math.max(...words.map((w) => w.length)) * 0.53)));

/** A dimension line: extension ticks, arrowheads, and the measurement set in the middle. */
function Dim({ children, color = C.line, style }: { children: ReactNode; color?: string; style?: CSSProperties }) {
  const head = (flip: boolean): CSSProperties => ({
    position: "absolute",
    top: "50%",
    [flip ? "right" : "left"]: 0,
    width: 0,
    height: 0,
    marginTop: -4,
    borderTop: "4px solid transparent",
    borderBottom: "4px solid transparent",
    [flip ? "borderLeft" : "borderRight"]: `9px solid ${color}`,
  });
  return (
    <div style={{ position: "relative", height: 18, borderLeft: `1.5px solid ${color}`, borderRight: `1.5px solid ${color}`, display: "flex", alignItems: "center", justifyContent: "center", minWidth: 0, ...style }}>
      <i className="v09-dim" style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 1.5, marginTop: -0.75, background: color }} />
      <i style={head(false)} />
      <i style={head(true)} />
      <span className={M} style={{ ...anno, position: "relative", background: C.blue, color, padding: "0 7px", whiteSpace: "nowrap", fontWeight: 700 }}>{children}</span>
    </div>
  );
}

/** A lettered callout bubble, as used to key a note to the drawing. */
function Key({ children, color = C.line }: { children: ReactNode; color?: string }) {
  return (
    <span className={M} style={{ width: 22, height: 22, borderRadius: 11, border: `1.5px solid ${color}`, color, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11.5, fontWeight: 700, flex: "none", background: C.blue }}>
      {children}
    </span>
  );
}

function TitleBlock({ c, name, sheet }: { c: Content; name: string; sheet: string }) {
  const cell: CSSProperties = { padding: "6px 8px 7px", minWidth: 0 };
  const k: CSSProperties = { ...anno, fontSize: 8.5, color: C.soft };
  const v: CSSProperties = { ...anno, fontSize: 10.5, letterSpacing: "0.06em", fontWeight: 700, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };
  return (
    <div className={M} style={{ border: RULE, display: "grid", gridTemplateColumns: "1.1fr 1.35fr 0.75fr", background: C.blue }}>
      <div style={{ ...cell, borderRight: RULE }}>
        <p style={k}>Drawing</p>
        <p style={v}>{name}</p>
      </div>
      <div style={{ ...cell, borderRight: RULE }}>
        <p style={k}>Drawn from</p>
        <p style={v}>{c.app}</p>
      </div>
      <div style={cell}>
        <p style={k}>Sheet</p>
        <p style={v}>{sheet}</p>
      </div>
    </div>
  );
}

function Sheet({ children, height = 844, chrome, block }: { children: ReactNode; height?: number; chrome?: ReactNode; block: ReactNode }) {
  return (
    <div
      className={M}
      style={{
        width: 390,
        height,
        background: C.blue,
        backgroundImage:
          "linear-gradient(rgba(234,241,255,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(234,241,255,0.16) 1px, transparent 1px), linear-gradient(rgba(234,241,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(234,241,255,0.07) 1px, transparent 1px)",
        backgroundSize: "65px 65px, 65px 65px, 13px 13px, 13px 13px",
        color: C.line,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {chrome}
      <div style={{ padding: chrome ? "12px 16px 0" : "18px 16px 0", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>{children}</div>
      <div style={{ padding: "12px 16px 16px" }}>{block}</div>
    </div>
  );
}

/** Story chrome: a scale bar. Passed slides are solid, the rest are outlined, the live one fills in chalk. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px 0" }}>
      <div style={{ display: "flex", flex: 1, border: RULE, height: 9 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, borderLeft: i ? RULE : "none", background: i < at ? C.line : "transparent", position: "relative" }}>
            {i === at && <span style={{ position: "absolute", inset: 0, width: "58%", background: C.chalk }} />}
          </span>
        ))}
      </div>
      <span role="img" aria-label="Pause" style={{ width: 26, height: 24, border: RULE, display: "flex", alignItems: "center", justifyContent: "center", gap: 4, background: C.blue }}>
        <i style={{ width: 2.5, height: 10, background: C.line }} />
        <i style={{ width: 2.5, height: 10, background: C.line }} />
      </span>
    </div>
  );
}

function Head({ left, right }: { left: string; right: string }) {
  return (
    <p style={{ ...anno, display: "flex", justifyContent: "space-between", gap: 10, color: C.soft }}>
      <span style={{ color: C.line, fontWeight: 700 }}>{left}</span>
      <span style={{ textAlign: "right" }}>{right}</span>
    </p>
  );
}

function Note({ k, children, color }: { k: string; children: ReactNode; color?: string }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      <Key color={color}>{k}</Key>
      <div style={{ minWidth: 0, flex: 1 }}>{children}</div>
    </div>
  );
}

const sheetNo = (at: number, total: number) => `${at + 1} of ${total}`;

export function Landing({ c }: { c: Content }) {
  return (
    <Sheet block={<TitleBlock c={c} name={`Your ${c.year}`} sheet="Cover" />}>
      <Head left={c.app} right="For reference only" />
      <div style={{ marginTop: 60 }}>
        <Dim style={{ width: 232 }}>1 minute, start to end</Dim>
        <h1 className={D} style={{ ...title, fontSize: 104, marginTop: 14 }}>
          Your {c.year},
          <br />
          <span className="v09-hatch">as a</span>
          <br />
          <span className="v09-hatch" style={{ "--v09-stroke": C.chalk } as CSSProperties}>story.</span>
        </h1>
      </div>
      <div style={{ marginTop: 26 }}>
        <Note k="A">
          <p style={{ fontSize: 14.5, lineHeight: 1.5, margin: 0 }}>{c.landing.support}</p>
        </Note>
      </div>

      <div style={{ marginTop: "auto" }}>
        <div className={D} style={{ ...title, background: C.line, color: C.blue, padding: "18px 16px 16px", fontSize: 28, lineHeight: 1, display: "flex", justifyContent: "space-between", letterSpacing: "0.03em" }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <div style={{ marginTop: 12 }}>
          <Note k="B" color={C.chalk}>
            <p style={{ fontSize: 12.5, lineHeight: 1.5, margin: 0, color: C.soft }}>{c.landing.trust}</p>
          </Note>
        </div>
      </div>
    </Sheet>
  );
}

export function TradeCount({ c }: { c: Content }) {
  const { raw } = c.trades;
  return (
    <Sheet chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />} block={<TitleBlock c={c} name="The count" sheet={sheetNo(c.story.tradeCount, c.story.total)} />}>
      <Head left={`Trades · your ${c.year}`} right="Fig. 1" />
      <p className={D} style={{ ...title, fontSize: 44, marginTop: 30 }}>You made</p>
      <Dim style={{ marginTop: 14 }}>
        {c.trades.total} {c.trades.unit}
      </Dim>
      <p className={`${D} v09-hatch`} style={{ ...title, fontSize: 268, lineHeight: 0.8, marginTop: 14, textAlign: "center", letterSpacing: "0.01em" }}>{c.trades.total}</p>
      <p className={D} style={{ ...title, fontSize: 84, marginTop: 12 }}>{c.trades.unit}.</p>

      <div style={{ marginTop: "auto" }}>
        <div style={{ display: "flex" }}>
          <Dim style={{ flexGrow: raw.buys, flexBasis: 0 }} color={C.chalk}>
            {c.trades.buys} buys
          </Dim>
          <Dim style={{ flexGrow: raw.sells, flexBasis: 0, borderLeft: "none" }}>{c.trades.sells} sells</Dim>
        </div>
        <div style={{ display: "flex", height: 30, border: RULE, marginTop: 6 }}>
          <span style={{ flexGrow: raw.buys, flexBasis: 0, background: C.chalk }} />
          <span style={{ flexGrow: raw.sells, flexBasis: 0, borderLeft: RULE, backgroundImage: `repeating-linear-gradient(45deg, ${C.line} 0 1.5px, transparent 1.5px 7px)` }} />
        </div>
        <div style={{ marginTop: 14 }}>
          <Note k="A">
            <p className={D} style={{ ...title, fontSize: 30, lineHeight: 1 }}>
              <span style={{ color: C.chalk }}>{c.trades.tickers}</span> tickers traded
            </p>
          </Note>
        </div>
      </div>
    </Sheet>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  return (
    <Sheet chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />} block={<TitleBlock c={c} name="Trade days" sheet={sheetNo(c.story.yearPicture, c.story.total)} />}>
      <Head left={`Trade days · your ${c.year}`} right="Fig. 2" />
      <h2 className={D} style={{ ...title, fontSize: 56, marginTop: 18 }}>
        You traded on <span style={{ color: C.chalk }}>{calendar.tradingDays}</span> days.
      </h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", border: RULE, marginTop: 16, background: C.blue }}>
        {calendar.months.map((m) => (
          <div key={m.index} style={{ padding: "7px 7px 9px", borderLeft: m.index % 4 ? RULE : "none", borderTop: m.index > 3 ? RULE : "none", position: "relative" }}>
            <p style={{ ...anno, fontSize: 10, display: "flex", justifyContent: "space-between", fontWeight: 700, color: m.busiest ? C.chalk : C.line }}>
              <span>{m.short}</span>
              <span>{m.trades}</span>
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginTop: 6 }}>
              {Array.from({ length: m.lead }, (_, i) => (
                <span key={`l${i}`} />
              ))}
              {m.days.map((n, d) => (
                <i key={d} style={{ aspectRatio: "0.6", background: n ? (m.busiest ? C.chalk : C.line) : "transparent", boxShadow: n ? "none" : "inset 0 0 0 1px rgba(234,241,255,0.3)" }} />
              ))}
            </div>
            {m.busiest && (
              <span style={{ position: "absolute", right: -8, bottom: -8 }}>
                <Key color={C.chalk}>A</Key>
              </span>
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: "auto", display: "grid", gap: 12 }}>
        <Note k="A" color={C.chalk}>
          <p style={{ ...anno, color: C.soft }}>Busiest month · {calendar.busiestMonth.trades} trades</p>
          <p className={D} style={{ ...title, fontSize: 44, marginTop: 4, color: C.chalk }}>{calendar.busiestMonth.name}</p>
        </Note>
        <Note k="B">
          <p style={{ ...anno, color: C.soft }}>Busiest day · {calendar.busiestDay.trades} trades</p>
          <p className={D} style={{ ...title, fontSize: 44, marginTop: 4 }}>{calendar.busiestDay.label}</p>
        </Note>
      </div>
    </Sheet>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  return (
    <Sheet chrome={<Chrome at={c.story.nov5} total={c.story.total} />} block={<TitleBlock c={c} name={`Detail, ${nov5.date}`} sheet={sheetNo(c.story.nov5, c.story.total)} />}>
      <Head left={`${nov5.date} · ${nov5.title}`} right="Detail B" />
      <p className={D} style={{ ...title, fontSize: 42, marginTop: 26 }}>On {nov5.date}, you made</p>
      <div style={{ display: "flex", alignItems: "stretch", gap: 14, marginTop: 14 }}>
        <p className={`${D} v09-hatch`} style={{ ...title, fontSize: 290, lineHeight: 0.8, "--v09-stroke": C.chalk } as CSSProperties}>
          {nov5.count}
        </p>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", minWidth: 0, flex: 1 }}>
          <div style={{ display: "grid", borderTop: RULE }}>
            {nov5.tickers.map((t, i) => (
              <p key={t} style={{ ...anno, fontSize: 12, display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: RULE, padding: "7px 0" }}>
                <span style={{ color: C.soft }}>Item {i + 1}</span>
                <span className={D} style={{ fontSize: 26, lineHeight: 1, fontWeight: 700, letterSpacing: "0.06em" }}>{t}</span>
              </p>
            ))}
          </div>
          <p className={D} style={{ ...title, fontSize: 84, marginTop: 14 }}>{nov5.verb}.</p>
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        <Note k="A">
          <p style={{ fontSize: 14, lineHeight: 1.5, margin: 0 }}>{nov5.fact}</p>
        </Note>
      </div>

      <div style={{ marginTop: "auto", border: RULE, background: C.blue }}>
        <div style={{ display: "grid", gridTemplateColumns: "92px 1fr", borderBottom: RULE }}>
          <p style={{ ...anno, padding: "10px 8px", borderRight: RULE, color: C.soft }}>As drawn</p>
          <p style={{ fontSize: 14, lineHeight: 1.35, margin: 0, padding: "8px 10px" }}>{nov5.said}</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "92px 1fr" }}>
          <p style={{ ...anno, padding: "12px 8px", borderRight: RULE, color: C.chalk, fontWeight: 700 }}>As built</p>
          <p className={D} style={{ ...title, fontSize: 30, lineHeight: 1, padding: "10px 10px 9px", color: C.chalk }}>{nov5.did}</p>
        </div>
      </div>
    </Sheet>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  const size = fit(finale.words, 356, 132);
  return (
    <Sheet chrome={<Chrome at={c.story.finale} total={c.story.total} />} block={<TitleBlock c={c} name="The type" sheet={sheetNo(c.story.finale, c.story.total)} />}>
      <Head left={`Your archetype · your ${c.year}`} right="As built" />
      <Dim style={{ marginTop: 26 }}>Overall type</Dim>
      <h2 className={D} style={{ ...title, fontSize: size, marginTop: 14 }}>
        {finale.words.map((w, i) => (
          <span key={i} className={i === finale.words.length - 1 ? undefined : "v09-hatch"} style={{ display: "block", color: i === finale.words.length - 1 ? C.chalk : undefined }}>
            {w}
          </span>
        ))}
      </h2>

      <div style={{ marginTop: 24 }}>
        <Note k="A">
          <p style={{ fontSize: 15.5, lineHeight: 1.5, margin: 0 }}>{finale.roast}</p>
        </Note>
      </div>

      <div style={{ marginTop: "auto", display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr", border: RULE, background: C.blue }}>
        {finale.stats.map((s, i) => (
          <div key={s.label} style={{ padding: "8px 10px 9px", borderLeft: i ? RULE : "none" }}>
            <p style={{ ...anno, fontSize: 9.5, color: C.soft }}>{s.label}</p>
            <p className={D} style={{ ...title, fontSize: 44, marginTop: 5, color: i === 0 ? C.chalk : C.line }}>{s.value}</p>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  const size = fit(card.words, 356, 108);
  return (
    <Sheet
      height={693}
      block={
        <div className={M} style={{ border: RULE, display: "grid", gridTemplateColumns: "1fr 1.3fr", background: C.blue }}>
          <div style={{ padding: "6px 8px 7px", borderRight: RULE }}>
            <p style={{ ...anno, fontSize: 8.5, color: C.soft }}>Drawn from</p>
            <p style={{ ...anno, fontSize: 11.5, fontWeight: 700, marginTop: 3 }}>{c.app}</p>
          </div>
          <div style={{ padding: "6px 8px 7px" }}>
            <p style={{ ...anno, fontSize: 8.5, color: C.soft }}>Make yours</p>
            <p style={{ fontSize: 12.5, fontWeight: 700, margin: "2px 0 0", color: C.chalk }}>{card.address}</p>
          </div>
        </div>
      }
    >
      <Head left={`My ${c.year} archetype`} right="As built" />
      <Dim style={{ marginTop: 16 }}>Overall type</Dim>
      <h2 className={D} style={{ ...title, fontSize: size, marginTop: 12 }}>
        {card.words.map((w, i) => (
          <span key={i} className={i === card.words.length - 1 ? undefined : "v09-hatch"} style={{ display: "block", color: i === card.words.length - 1 ? C.chalk : undefined }}>
            {w}
          </span>
        ))}
      </h2>
      <div style={{ marginTop: 16 }}>
        <Note k="A">
          <p style={{ fontSize: 13, lineHeight: 1.48, margin: 0 }}>{card.roast}</p>
        </Note>
      </div>

      <div style={{ marginTop: "auto", border: RULE, background: C.blue }}>
        <div style={{ display: "grid", gridTemplateColumns: "0.8fr 1.2fr" }}>
          <div style={{ padding: "7px 10px 8px", borderRight: RULE }}>
            <p style={{ ...anno, fontSize: 9.5, color: C.soft }}>Trades</p>
            <p className={D} style={{ ...title, fontSize: 42, marginTop: 4, color: C.chalk }}>{card.trades}</p>
          </div>
          <div style={{ padding: "7px 10px 8px" }}>
            <p style={{ ...anno, fontSize: 9.5, color: C.soft }}>Busiest month</p>
            <p className={D} style={{ ...title, fontSize: 42, marginTop: 4 }}>{card.busiestMonth}</p>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", borderTop: RULE }}>
          {card.tickers.map((t, i) => (
            <p key={t} style={{ ...anno, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 10px", borderLeft: i ? RULE : "none" }}>
              <span style={{ color: C.soft }}>{i + 1}</span>
              <span className={D} style={{ fontSize: 24, lineHeight: 1, fontWeight: 700, letterSpacing: "0.06em" }}>{t}</span>
            </p>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
