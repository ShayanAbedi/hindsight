import type { CSSProperties, ReactNode } from "react";
import type { Content } from "./content";
import { display, text } from "./fonts";
import "./v06.css";

/**
 * v06 Riso Poster. Two inks on cream stock: blue and fluorescent pink, and
 * the purple where they overprint. Loud. Signature: every headline is printed
 * twice, pink under blue and a little off register, over halftone dots, with
 * a starburst sticker shouting one fact per screen.
 */
const C = {
  paper: "#F7F0DE",
  blue: "#1F3FD1",
  pink: "#FF4F7B",
  over: "#1F1465",
} as const;

const D = display.className;
const T = text.className;

const poster: CSSProperties = { textTransform: "uppercase", lineHeight: 0.92, margin: 0, fontWeight: 400 };
const small: CSSProperties = { fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", lineHeight: 1.15, margin: 0, color: C.blue };

/** Largest size at which the longest word fits `width`; these caps run about 0.74em wide. */
const fit = (words: string[], width: number, max: number) => Math.min(max, Math.floor(width / (Math.max(...words.map((w) => w.length)) * 0.74)));

/** Two plates: pink first, blue multiplied on top, off register by `off` px. */
function Mis({ children, off = 5, top = C.blue, under = C.pink }: { children: ReactNode; off?: number; top?: string; under?: string }) {
  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      <span aria-hidden className="v06-plate" style={{ position: "absolute", left: off, top: off * 0.8, color: under, whiteSpace: "nowrap" }}>
        {children}
      </span>
      <span style={{ position: "relative", color: top, mixBlendMode: "multiply", whiteSpace: "nowrap" }}>{children}</span>
    </span>
  );
}

function Dots({ style, color = C.pink, size = 9 }: { style: CSSProperties; color?: string; size?: number }) {
  return <div aria-hidden style={{ position: "absolute", backgroundImage: `radial-gradient(${color} 36%, transparent 38%)`, backgroundSize: `${size}px ${size}px`, ...style }} />;
}

/** The starburst sticker. */
function Burst({ size, children, fill = C.pink, color = C.over, rotate = -12, style }: { size: number; children: ReactNode; fill?: string; color?: string; rotate?: number; style?: CSSProperties }) {
  const points = Array.from({ length: 36 }, (_, i) => {
    const r = i % 2 ? 41 : 50;
    const a = (i / 36) * Math.PI * 2;
    return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
  }).join(" ");
  return (
    <div style={{ width: size, height: size, position: "relative", flex: "none", ...style }}>
      <svg className="v06-burst" viewBox="0 0 100 100" width={size} height={size} aria-hidden style={{ position: "absolute", inset: 0 }}>
        <polygon points={points} fill={fill} />
      </svg>
      <div className={D} style={{ ...poster, position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", color, transform: `rotate(${rotate}deg)`, lineHeight: 1 }}>
        {children}
      </div>
    </div>
  );
}

function Sheet({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div
      className={T}
      style={{
        width: 390,
        height,
        background: C.paper,
        backgroundImage: "radial-gradient(rgba(31,20,101,0.07) 0.5px, transparent 0.6px)",
        backgroundSize: "3px 3px",
        color: C.blue,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {chrome}
      <div style={{ padding: chrome ? "12px 18px 18px" : "18px 18px 18px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0, position: "relative" }}>{children}</div>
    </div>
  );
}

/** Story chrome: fat blue bars, the live one in pink, and a pink pause dot. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px 0", position: "relative", zIndex: 2 }}>
      <div style={{ display: "flex", gap: 3, flex: 1 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 7, borderRadius: 4, background: i < at ? C.blue : "rgba(31,63,209,0.22)", position: "relative", overflow: "hidden" }}>
            {i === at && <span style={{ position: "absolute", inset: 0, width: "58%", background: C.pink }} />}
          </span>
        ))}
      </div>
      <span role="img" aria-label="Pause" style={{ width: 30, height: 30, borderRadius: 15, background: C.pink, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
        <i style={{ width: 4, height: 11, background: C.over }} />
        <i style={{ width: 4, height: 11, background: C.over }} />
      </span>
    </div>
  );
}

function Tag({ children, pink, tilt = 0, grow }: { children: ReactNode; pink?: boolean; tilt?: number; grow?: number }) {
  return (
    <div style={{ flex: grow, background: pink ? C.pink : C.blue, color: pink ? C.over : C.paper, padding: "10px 12px 9px", transform: `rotate(${tilt}deg)`, minWidth: 0 }}>{children}</div>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Sheet>
      <div aria-hidden style={{ position: "absolute", width: 330, height: 330, borderRadius: "50%", background: C.pink, right: -120, top: 60 }} />
      <Dots style={{ left: -20, top: 270, width: 230, height: 150 }} color={C.blue} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", position: "relative" }}>
        <p style={{ ...small, fontSize: 13 }}>{c.app}</p>
        <p style={{ ...small, color: C.over }}>Edition of one</p>
      </div>

      <h1 className={D} style={{ ...poster, fontSize: 70, marginTop: 50, transform: "rotate(-4deg)", transformOrigin: "left center", position: "relative" }}>
        <Mis>Your</Mis>
        <br />
        <Mis>{c.year},</Mis>
        <br />
        <Mis>as a</Mis>
        <br />
        <Mis>story.</Mis>
      </h1>

      <Burst size={128} style={{ position: "absolute", right: 12, top: 468 }} fill={C.blue} color={C.paper}>
        <span style={{ fontSize: 34 }}>1</span>
        <span style={{ fontSize: 15, marginTop: 2 }}>minute</span>
      </Burst>

      <p style={{ fontSize: 19, lineHeight: 1.3, fontWeight: 600, margin: "40px 0 0", maxWidth: 222, position: "relative", background: C.paper, padding: "8px 10px", marginLeft: -10 }}>{c.landing.support}</p>

      <div style={{ marginTop: "auto", position: "relative" }}>
        <div className={D} style={{ ...poster, background: C.blue, color: C.paper, padding: "22px 16px 20px", fontSize: 16.5, lineHeight: 1, whiteSpace: "nowrap", boxShadow: `7px 7px 0 ${C.pink}`, display: "flex", justifyContent: "space-between" }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <p style={{ fontSize: 14, lineHeight: 1.4, fontWeight: 500, margin: "18px 0 0" }}>{c.landing.trust}</p>
      </div>
    </Sheet>
  );
}

export function TradeCount({ c }: { c: Content }) {
  return (
    <Sheet chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <Dots style={{ right: -30, top: 40, width: 260, height: 330, borderRadius: "50%" }} />
      <p style={{ ...small, position: "relative" }}>Trades · your {c.year}</p>
      <div style={{ transform: "rotate(-5deg)", transformOrigin: "left center", marginTop: 34, position: "relative" }}>
        <p className={D} style={{ ...poster, fontSize: 40 }}>You made</p>
        <p className={D} style={{ ...poster, fontSize: 150, lineHeight: 0.88, marginTop: 8, marginLeft: -4 }}>
          <Mis off={8}>{c.trades.total}</Mis>
        </p>
        <p className={D} style={{ ...poster, fontSize: 70, marginTop: 6 }}>
          <Mis>{c.trades.unit}.</Mis>
        </p>
      </div>

      <Burst size={150} style={{ position: "absolute", right: 14, top: 420 }}>
        <span style={{ fontSize: 48 }}>{c.trades.tickers}</span>
        <span style={{ fontSize: 13, marginTop: 2 }}>tickers</span>
        <span style={{ fontSize: 13 }}>traded</span>
      </Burst>

      <div style={{ marginTop: "auto", display: "flex", gap: 6, position: "relative" }}>
        <Tag grow={c.trades.raw.buys} tilt={-1.5}>
          <p className={D} style={{ ...poster, fontSize: 78 }}>{c.trades.buys}</p>
          <p style={{ ...small, color: "inherit", marginTop: 6, fontSize: 13 }}>Buys · {c.trades.buyPct}%</p>
        </Tag>
        <Tag grow={c.trades.raw.sells} pink tilt={2}>
          <p className={D} style={{ ...poster, fontSize: 78 }}>{c.trades.sells}</p>
          <p style={{ ...small, color: "inherit", marginTop: 6, fontSize: 13 }}>Sells · {100 - c.trades.buyPct}%</p>
        </Tag>
      </div>
    </Sheet>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  return (
    <Sheet chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <p style={small}>Trade days · your {c.year}</p>
      <h2 className={D} style={{ ...poster, fontSize: 37, marginTop: 14, transform: "rotate(-2deg)", transformOrigin: "left center", whiteSpace: "nowrap" }}>
        You traded on
        <br />
        <span style={{ fontSize: 58 }}>
          <Mis>{calendar.tradingDays} days.</Mis>
        </span>
      </h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "10px 8px", marginTop: 22 }}>
        {calendar.months.map((m) => (
          <div key={m.index} style={{ background: m.busiest ? C.pink : "transparent", padding: "6px 5px 7px", margin: "0 -1px", transform: m.busiest ? "rotate(-3deg) scale(1.06)" : "none", boxShadow: m.busiest ? `4px 4px 0 ${C.blue}` : "none" }}>
            <p className={D} style={{ ...poster, fontSize: 13, lineHeight: 1, display: "flex", justifyContent: "space-between", color: m.busiest ? C.over : C.blue }}>
              <span>{m.short}</span>
              <span>{m.trades}</span>
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 1.5, marginTop: 6 }}>
              {Array.from({ length: m.lead }, (_, i) => (
                <span key={`l${i}`} />
              ))}
              {m.days.map((n, d) => (
                <span key={d} style={{ aspectRatio: "0.6", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <i style={{ display: "block", borderRadius: "50%", width: n ? `${Math.min(100, 66 + 12 * n)}%` : "30%", aspectRatio: "1", background: n ? (m.busiest ? C.over : C.blue) : m.busiest ? "rgba(31,20,101,0.35)" : "rgba(31,63,209,0.3)" }} />
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "auto", display: "flex", alignItems: "center", gap: 10 }}>
        <Burst size={170} rotate={-8} style={{ marginLeft: -8, marginBottom: -6 }}>
          <span className={T} style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.1em" }}>Busiest month</span>
          <span style={{ fontSize: 26, marginTop: 5 }}>{calendar.busiestMonth.name}</span>
          <span className={T} style={{ fontSize: 13, fontWeight: 700, marginTop: 5, textTransform: "none" }}>{calendar.busiestMonth.trades} trades</span>
        </Burst>
        <Tag grow={1} tilt={2}>
          <p style={{ ...small, color: "inherit", fontSize: 11 }}>Busiest day</p>
          <p className={D} style={{ ...poster, fontSize: 40, marginTop: 7 }}>{calendar.busiestDay.label}</p>
          <p style={{ ...small, color: "inherit", marginTop: 7, fontSize: 13, textTransform: "none", letterSpacing: "0.02em" }}>{calendar.busiestDay.trades} trades</p>
        </Tag>
      </div>
    </Sheet>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  return (
    <Sheet chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <Dots style={{ left: -40, top: 90, width: 270, height: 270, borderRadius: "50%" }} color={C.blue} size={10} />
      <p style={{ ...small, position: "relative", background: C.pink, color: C.over, alignSelf: "flex-start", padding: "6px 9px" }}>
        {nov5.date} · {nov5.title}
      </p>
      <div style={{ position: "relative", marginTop: 20, transform: "rotate(-3deg)", transformOrigin: "left center" }}>
        <p className={D} style={{ ...poster, fontSize: 25, whiteSpace: "nowrap", background: C.paper, display: "inline-block", padding: "4px 6px", marginLeft: -6 }}>On {nov5.date}, you made</p>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 12, marginTop: 4 }}>
          <p className={D} style={{ ...poster, fontSize: 236, lineHeight: 0.8 }}>
            <Mis off={10} top={C.pink} under={C.blue}>
              {nov5.count}
            </Mis>
          </p>
          <p className={D} style={{ ...poster, fontSize: 50, paddingBottom: 6 }}>
            <Mis>{nov5.verb}.</Mis>
          </p>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: "auto", position: "relative" }}>
        {nov5.tickers.map((t, i) => (
          <span key={t} className={D} style={{ ...poster, flex: 1, textAlign: "center", fontSize: 24, lineHeight: 1, background: C.blue, color: C.paper, padding: "18px 0 15px", transform: `rotate(${[-3, 2, -2][i % 3]}deg)` }}>
            {t}
          </span>
        ))}
      </div>
      <p style={{ fontSize: 20, lineHeight: 1.3, fontWeight: 600, margin: "22px 0 0", position: "relative" }}>{nov5.fact}</p>

      <div style={{ marginTop: "auto", background: C.pink, color: C.over, padding: "14px 16px 15px", transform: "rotate(1.5deg)", boxShadow: `7px 7px 0 ${C.blue}`, marginRight: 8 }}>
        <p style={{ fontSize: 17, lineHeight: 1.25, fontWeight: 600, margin: 0 }}>{nov5.said}</p>
        <p className={D} style={{ ...poster, fontSize: 28, lineHeight: 1.02, marginTop: 6 }}>{nov5.did}</p>
      </div>
    </Sheet>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Sheet chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <div aria-hidden style={{ position: "absolute", width: 300, height: 300, borderRadius: "50%", background: C.pink, right: -90, top: 6 }} />
      <Dots style={{ left: -30, top: 150, width: 200, height: 120 }} color={C.blue} />
      <p style={{ ...small, position: "relative" }}>Your archetype · your {c.year}</p>
      <h2 className={D} style={{ ...poster, fontSize: fit(finale.words, 330, 96), marginTop: 30, transform: "rotate(-4deg)", transformOrigin: "left center", position: "relative" }}>
        {finale.words.map((w, i) => (
          <span key={i} style={{ display: "block" }}>
            <Mis off={6}>{w}</Mis>
          </span>
        ))}
      </h2>

      <p style={{ fontSize: 20.5, lineHeight: 1.33, fontWeight: 600, margin: "auto -8px 0", padding: "14px 14px 15px", background: C.paper, boxShadow: `6px 6px 0 ${C.blue}`, position: "relative" }}>{finale.roast}</p>

      <div style={{ marginTop: "auto", display: "flex", gap: 6, position: "relative" }}>
        {finale.stats.map((s, i) => (
          <Tag key={s.label} grow={1} pink={i === 1} tilt={[-2, 1.5, -1][i % 3]}>
            <p className={D} style={{ ...poster, fontSize: 26, paddingTop: 14, whiteSpace: "nowrap" }}>{s.value}</p>
            <p style={{ ...small, color: "inherit", marginTop: 8, fontSize: 11, paddingBottom: 6 }}>{s.label}</p>
          </Tag>
        ))}
      </div>
    </Sheet>
  );
}

export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Sheet height={693}>
      <div aria-hidden style={{ position: "absolute", width: 280, height: 280, borderRadius: "50%", background: C.pink, right: -90, top: -10 }} />
      <Dots style={{ left: -30, top: 110, width: 190, height: 110 }} color={C.blue} />
      <div style={{ display: "flex", justifyContent: "space-between", position: "relative" }}>
        <p style={{ ...small, fontSize: 13 }}>{c.app}</p>
        <p style={{ ...small, color: C.over }}>My {c.year}</p>
      </div>
      <h2 className={D} style={{ ...poster, fontSize: fit(card.words, 330, 84), marginTop: 26, transform: "rotate(-4deg)", transformOrigin: "left center", position: "relative" }}>
        {card.words.map((w, i) => (
          <span key={i} style={{ display: "block" }}>
            <Mis off={6}>{w}</Mis>
          </span>
        ))}
      </h2>
      <p style={{ fontSize: 16.5, lineHeight: 1.33, fontWeight: 600, margin: "auto -6px 0", padding: "12px 12px 13px", background: C.paper, boxShadow: `6px 6px 0 ${C.blue}`, position: "relative" }}>{card.roast}</p>

      <div style={{ marginTop: "auto", position: "relative" }}>
        <div style={{ display: "flex", gap: 6, alignItems: "stretch" }}>
          <Tag grow={0.8} tilt={-2}>
            <p className={D} style={{ ...poster, fontSize: 40 }}>{card.trades}</p>
            <p style={{ ...small, color: "inherit", marginTop: 5, fontSize: 11 }}>Trades</p>
          </Tag>
          <Tag grow={1.2} pink tilt={1.5}>
            <p className={D} style={{ ...poster, fontSize: 30, lineHeight: "37px" }}>{card.busiestMonth}</p>
            <p style={{ ...small, color: "inherit", marginTop: 5, fontSize: 11 }}>Busiest month</p>
          </Tag>
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
          {card.tickers.map((t, i) => (
            <span key={t} className={D} style={{ ...poster, flex: 1, textAlign: "center", fontSize: 19, lineHeight: 1, border: `3px solid ${C.blue}`, padding: "9px 0 7px", background: C.paper }}>
              <span style={{ color: C.over, fontSize: 12, verticalAlign: "top", marginRight: 4 }}>{i + 1}</span>
              {t}
            </span>
          ))}
        </div>
        <p style={{ ...small, display: "flex", justifyContent: "space-between", marginTop: 12 }}>
          <span>Make yours</span>
          <span style={{ textTransform: "none", letterSpacing: "0.03em", fontSize: 13.5, color: C.over }}>{card.address}</span>
        </p>
      </div>
    </Sheet>
  );
}
