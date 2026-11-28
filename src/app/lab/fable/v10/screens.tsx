import type { CSSProperties, ReactNode } from "react";
import type { Content } from "./content";
import { display, mono } from "./fonts";
import "./v10.css";

/**
 * v10 Foil Card. Aubergine black with a pastel holographic foil. Signature:
 * every screen is a collectible card (name bar, art window, type line, text
 * box, collector number) edged in foil that shifts as if tilted in the light.
 */
const C = {
  table: "#110D19",
  face: "#1C1629",
  box: "#271F3A",
  text: "#F4EEFF",
  muted: "#B6ABCF",
  hair: "rgba(244,238,255,0.16)",
  dark: "#171022",
} as const;

const D = display.className;
const M = mono.className;

const tiny: CSSProperties = { fontSize: 10, lineHeight: 1.2, letterSpacing: "0.12em", textTransform: "uppercase", margin: 0, color: C.muted };
const heavy: CSSProperties = { fontWeight: 800, lineHeight: 0.92, letterSpacing: "-0.035em", margin: 0 };

/** Largest size at which the longest word fits `width`; this face runs about 0.58em a letter. */
const fit = (words: string[], width: number, max: number) => Math.min(max, Math.floor(width / (Math.max(...words.map((w) => w.length)) * 0.58)));

/** Story chrome: rounded pips, the live one in foil, and a ringed pause. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px 0" }}>
      <div style={{ display: "flex", gap: 3, flex: 1 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: i < at ? C.text : "rgba(244,238,255,0.2)", position: "relative", overflow: "hidden" }}>
            {i === at && <span className="v10-foil" style={{ position: "absolute", inset: 0, width: "58%", borderRadius: 3 }} />}
          </span>
        ))}
      </div>
      <span role="img" aria-label="Pause" style={{ width: 26, height: 26, borderRadius: 13, border: `1.5px solid ${C.text}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 3.5 }}>
        <i style={{ width: 2.5, height: 9, borderRadius: 1, background: C.text }} />
        <i style={{ width: 2.5, height: 9, borderRadius: 1, background: C.text }} />
      </span>
    </div>
  );
}

/** The card: foil edge, name bar, body, and a collector line along the bottom. */
function Card({ name, number, children, footer, plainFooter, height = 844, chrome, c }: { name: string; number: string; children: ReactNode; footer: string; plainFooter?: boolean; height?: number; chrome?: ReactNode; c: Content }) {
  return (
    <div className={D} style={{ width: 390, height, background: C.table, backgroundImage: "radial-gradient(120% 60% at 50% 0%, rgba(199,166,255,0.2), transparent 70%)", color: C.text, display: "flex", flexDirection: "column" }}>
      {chrome}
      <div className="v10-foil" style={{ margin: chrome ? "12px 12px 14px" : "14px 12px 14px", padding: 5, borderRadius: 24, flex: 1, minHeight: 0, display: "flex", boxShadow: "0 0 34px rgba(199,166,255,0.28)" }}>
        <div style={{ background: C.face, borderRadius: 19.5, flex: 1, minWidth: 0, display: "flex", flexDirection: "column", padding: "11px 11px 9px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: C.box, border: `1px solid ${C.hair}`, borderRadius: 10, padding: "8px 11px 8px" }}>
            <p style={{ ...heavy, fontSize: 19, lineHeight: 1.1, letterSpacing: "-0.02em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</p>
            <p className={M} style={{ ...tiny, fontSize: 10.5, color: C.text, whiteSpace: "nowrap" }}>{number}</p>
          </div>
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", paddingTop: 9 }}>{children}</div>
          <p className={M} style={{ ...tiny, fontSize: 8.5, display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingTop: 8 }}>
            <span>
              {c.app} · {c.year}
            </span>
            <span style={plainFooter ? { textTransform: "none", letterSpacing: "0.04em", fontSize: 12, fontWeight: 600, color: C.text } : undefined}>{footer}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function Art({ children, foil, style }: { children: ReactNode; foil?: boolean; style?: CSSProperties }) {
  return (
    <div
      className={foil ? "v10-foil" : undefined}
      style={{
        borderRadius: 12,
        border: `1px solid ${C.hair}`,
        background: foil ? undefined : "radial-gradient(90% 80% at 50% 30%, #3A2C5C 0%, #1A1328 78%)",
        color: foil ? C.dark : C.text,
        padding: "16px 14px",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function TypeLine({ left, right }: { left: string; right?: string }) {
  return (
    <p className={M} style={{ ...tiny, fontSize: 10, color: C.text, display: "flex", justifyContent: "space-between", gap: 8, padding: "9px 4px 8px" }}>
      <span>{left}</span>
      {right && <span style={{ color: C.muted }}>{right}</span>}
    </p>
  );
}

function TextBox({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ background: C.box, border: `1px solid ${C.hair}`, borderRadius: 12, padding: "13px 13px 14px", ...style }}>{children}</div>;
}

const numberOf = (at: number, total: number) => `${String(at + 1).padStart(2, "0")}/${total}`;

export function Landing({ c }: { c: Content }) {
  return (
    <Card c={c} name={c.app} number={String(c.year)} footer="Read-only">
      <Art foil style={{ flex: 1, justifyContent: "flex-end", padding: "18px 16px 20px" }}>
        <p className={M} style={{ ...tiny, color: C.dark, fontSize: 10.5, fontWeight: 600, position: "absolute", top: 16, left: 16 }}>Your year in the market</p>
        <h1 style={{ ...heavy, fontSize: 80 }}>
          Your
          <br />
          {c.year},
          <br />
          as a
          <br />
          story.
        </h1>
      </Art>
      <TypeLine left="Recap · one minute" right="Starter" />
      <TextBox>
        <p style={{ fontSize: 17.5, lineHeight: 1.33, fontWeight: 500, margin: 0 }}>{c.landing.support}</p>
        <div style={{ background: C.text, color: C.dark, borderRadius: 30, padding: "17px 20px", marginTop: 14, fontSize: 17.5, fontWeight: 700, lineHeight: 1, display: "flex", justifyContent: "space-between" }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <p className={M} style={{ fontSize: 10.5, lineHeight: 1.55, color: C.muted, margin: "12px 2px 0" }}>{c.landing.trust}</p>
      </TextBox>
    </Card>
  );
}

function Meter({ name, value, share }: { name: string; value: string; share: number }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr auto", alignItems: "end", gap: "6px 10px" }}>
      <p className={M} style={{ ...tiny, fontSize: 10.5 }}>{name}</p>
      <p style={{ ...heavy, fontSize: 34 }}>{value}</p>
      <div style={{ gridColumn: "1 / -1", height: 6, borderRadius: 3, background: "rgba(244,238,255,0.14)", overflow: "hidden" }}>
        <div className="v10-foil" style={{ width: `${Math.max(4, share * 100)}%`, height: "100%", borderRadius: 3 }} />
      </div>
    </div>
  );
}

export function TradeCount({ c }: { c: Content }) {
  const { raw } = c.trades;
  return (
    <Card c={c} name="The Count" number={numberOf(c.story.tradeCount, c.story.total)} footer={`${c.trades.buys}/${c.trades.sells}`} chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <Art style={{ flex: 1, justifyContent: "center", alignItems: "center", textAlign: "center" }}>
        <p style={{ fontSize: 24, fontWeight: 600, margin: 0, lineHeight: 1 }}>You made</p>
        <p className="v10-foil v10-foil-text" style={{ ...heavy, fontSize: 184, lineHeight: 0.9, marginTop: 6 }}>{c.trades.total}</p>
        <p style={{ ...heavy, fontSize: 58, marginTop: 2 }}>{c.trades.unit}.</p>
      </Art>
      <TypeLine left={`Trades · your ${c.year}`} right={`Buys ${c.trades.buyPct}% · sells ${100 - c.trades.buyPct}%`} />
      <TextBox style={{ display: "grid", gap: 14 }}>
        <Meter name="Buys" value={c.trades.buys} share={raw.trades ? raw.buys / raw.trades : 0} />
        <Meter name="Sells" value={c.trades.sells} share={raw.trades ? raw.sells / raw.trades : 0} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: `1px solid ${C.hair}`, paddingTop: 12 }}>
          <p className={M} style={{ ...tiny, fontSize: 10.5 }}>Tickers traded</p>
          <p style={{ ...heavy, fontSize: 34 }}>{c.trades.tickers}</p>
        </div>
      </TextBox>
    </Card>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  return (
    <Card c={c} name="The Calendar" number={numberOf(c.story.yearPicture, c.story.total)} footer={`${calendar.tradingDays} days`} chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <Art style={{ flex: 1, padding: "14px 12px 12px" }}>
        <p style={{ ...heavy, fontSize: 40, lineHeight: 1, letterSpacing: "-0.03em" }}>
          You traded on{" "}
          <span className="v10-foil v10-foil-text">
            {calendar.tradingDays} days.
          </span>
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "14px 9px", marginTop: "auto" }}>
          {calendar.months.map((m) => (
            <div key={m.index}>
              <p className={M} style={{ ...tiny, fontSize: 9, display: "flex", justifyContent: "space-between", color: m.busiest ? C.text : C.muted, fontWeight: m.busiest ? 700 : 400 }}>
                <span>{m.short}</span>
                <span>{m.trades}</span>
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginTop: 5, padding: m.busiest ? 3 : 0, margin: m.busiest ? "2px -3px -3px" : "5px 0 0", borderRadius: 5, boxShadow: m.busiest ? `0 0 0 1.5px ${C.text}` : "none" }}>
                {Array.from({ length: m.lead }, (_, i) => (
                  <span key={`l${i}`} />
                ))}
                {m.days.map((n, d) => (
                  <i key={d} className={n ? "v10-foil" : undefined} style={{ aspectRatio: "0.66", borderRadius: 2, background: n ? undefined : "rgba(244,238,255,0.12)", opacity: n ? 0.6 + 0.4 * Math.min(1, n / 3) : 1 }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Art>
      <TypeLine left={`Trade days · your ${c.year}`} />
      <TextBox style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 12 }}>
        <div>
          <p className={M} style={tiny}>Busiest month</p>
          <p className="v10-foil v10-foil-text" style={{ ...heavy, fontSize: 36, lineHeight: 1.08, marginTop: 6 }}>{calendar.busiestMonth.name}</p>
          <p style={{ fontSize: 15, fontWeight: 600, margin: "3px 0 0" }}>{calendar.busiestMonth.trades} trades</p>
        </div>
        <div style={{ borderLeft: `1px solid ${C.hair}`, paddingLeft: 12 }}>
          <p className={M} style={tiny}>Busiest day</p>
          <p style={{ ...heavy, fontSize: 36, lineHeight: 1.08, marginTop: 6 }}>{calendar.busiestDay.label}</p>
          <p style={{ fontSize: 15, fontWeight: 600, margin: "3px 0 0" }}>{calendar.busiestDay.trades} trades</p>
        </div>
      </TextBox>
    </Card>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  return (
    <Card c={c} name={nov5.date} number={numberOf(c.story.nov5, c.story.total)} footer={nov5.tickers.join(" ")} chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <Art style={{ flex: 1, justifyContent: "center" }}>
        <p style={{ fontSize: 24, fontWeight: 600, margin: 0, lineHeight: 1 }}>On {nov5.date}, you made</p>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: 6 }}>
          <p className="v10-foil v10-foil-text" style={{ ...heavy, fontSize: 240, lineHeight: 0.84 }}>{nov5.count}</p>
          <p style={{ ...heavy, fontSize: 70, paddingBottom: 12 }}>{nov5.verb}.</p>
        </div>
        <div style={{ display: "flex", gap: 7, marginTop: 14 }}>
          {nov5.tickers.map((t) => (
            <span key={t} className={M} style={{ flex: 1, textAlign: "center", fontSize: 14, fontWeight: 600, letterSpacing: "0.08em", border: `1px solid ${C.text}`, borderRadius: 20, padding: "8px 0 7px" }}>
              {t}
            </span>
          ))}
        </div>
      </Art>
      <TypeLine left={`${nov5.date} · ${nov5.title}`} />
      <TextBox>
        <p style={{ fontSize: 16.5, lineHeight: 1.33, fontStyle: "italic", fontWeight: 500, margin: 0, color: C.muted }}>{nov5.fact}</p>
        <div style={{ borderTop: `1px solid ${C.hair}`, marginTop: 12, paddingTop: 12 }}>
          <p className={M} style={tiny}>From your quiz</p>
          <p style={{ fontSize: 16, lineHeight: 1.3, fontWeight: 500, margin: "7px 0 0" }}>{nov5.said}</p>
          <p style={{ ...heavy, fontSize: 27, lineHeight: 1.05, marginTop: 3, letterSpacing: "-0.03em" }}>{nov5.did}</p>
        </div>
      </TextBox>
    </Card>
  );
}

function Stats({ stats }: { stats: { label: string; value: string }[] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr", gap: 7, marginTop: 9 }}>
      {stats.map((s, i) => (
        <div key={s.label} style={{ background: C.box, border: `1px solid ${C.hair}`, borderRadius: 12, padding: "9px 10px 10px" }}>
          <p className={M} style={{ ...tiny, fontSize: 8.5 }}>{s.label}</p>
          <p className={i === 0 ? "v10-foil v10-foil-text" : undefined} style={{ ...heavy, fontSize: 28, marginTop: 6, letterSpacing: "-0.03em" }}>{s.value}</p>
        </div>
      ))}
    </div>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Card c={c} name={finale.archetype} number={numberOf(c.story.finale, c.story.total)} footer="Holo" chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <Art foil style={{ flex: 1, justifyContent: "flex-end", padding: "18px 16px 18px" }}>
        <p className={M} style={{ ...tiny, color: C.dark, fontSize: 10.5, fontWeight: 600, position: "absolute", top: 16, left: 16 }}>Your archetype</p>
        <h2 style={{ ...heavy, fontSize: fit(finale.words, 300, 104) }}>
          {finale.words.map((w, i) => (
            <span key={i} style={{ display: "block" }}>
              {w}
            </span>
          ))}
        </h2>
      </Art>
      <TypeLine left={`Archetype · your ${c.year}`} right="The rare pull" />
      <TextBox>
        <p style={{ fontSize: 17, lineHeight: 1.35, fontWeight: 500, margin: 0 }}>{finale.roast}</p>
      </TextBox>
      <Stats stats={finale.stats} />
    </Card>
  );
}

export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Card c={c} name={card.archetype} number={`My ${c.year}`} footer={card.address} plainFooter height={693}>
      <Art foil style={{ flex: 1, justifyContent: "flex-end", padding: "16px 16px 16px" }}>
        <p className={M} style={{ ...tiny, color: C.dark, fontSize: 10.5, fontWeight: 600, position: "absolute", top: 14, left: 16 }}>My archetype</p>
        <h2 style={{ ...heavy, fontSize: fit(card.words, 300, 86) }}>
          {card.words.map((w, i) => (
            <span key={i} style={{ display: "block" }}>
              {w}
            </span>
          ))}
        </h2>
      </Art>
      <TextBox style={{ marginTop: 9, padding: "11px 13px 12px" }}>
        <p style={{ fontSize: 14.5, lineHeight: 1.35, fontWeight: 500, margin: 0 }}>{card.roast}</p>
      </TextBox>
      <div style={{ display: "grid", gridTemplateColumns: "0.75fr 1.25fr", gap: 7, marginTop: 7 }}>
        <div style={{ background: C.box, border: `1px solid ${C.hair}`, borderRadius: 12, padding: "8px 10px 9px" }}>
          <p className={M} style={{ ...tiny, fontSize: 8.5 }}>Trades</p>
          <p className="v10-foil v10-foil-text" style={{ ...heavy, fontSize: 30, marginTop: 5 }}>{card.trades}</p>
        </div>
        <div style={{ background: C.box, border: `1px solid ${C.hair}`, borderRadius: 12, padding: "8px 10px 9px" }}>
          <p className={M} style={{ ...tiny, fontSize: 8.5 }}>Busiest month</p>
          <p style={{ ...heavy, fontSize: 30, marginTop: 5 }}>{card.busiestMonth}</p>
        </div>
      </div>
      <div style={{ display: "flex", gap: 7, marginTop: 7 }}>
        {card.tickers.map((t, i) => (
          <span key={t} className={M} style={{ flex: 1, textAlign: "center", fontSize: 13, fontWeight: 600, letterSpacing: "0.06em", border: `1px solid ${C.text}`, borderRadius: 20, padding: "7px 0 6px" }}>
            <span style={{ color: C.muted, marginRight: 6 }}>{i + 1}</span>
            {t}
          </span>
        ))}
      </div>
    </Card>
  );
}
