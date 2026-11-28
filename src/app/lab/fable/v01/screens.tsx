import type { CSSProperties, ReactNode } from "react";
import type { Content } from "./content";
import { display, label, text } from "./fonts";

/**
 * v01 Morning Edition. A financial broadsheet's front page: newsprint ground,
 * black ink and one oxblood spot colour. Signature: the masthead folio between
 * double rules, carried on every screen, with kickers, column rules and jump lines.
 */
const C = {
  paper: "#EFEADF",
  tint: "#E3DCCB",
  ink: "#15120E",
  soft: "#4A443B",
  red: "#A8201A",
} as const;

const D = display.className;
const T = text.className;
const L = label.className;

const caps: CSSProperties = { textTransform: "uppercase", letterSpacing: "0.14em", fontWeight: 700, fontSize: 10.5, lineHeight: 1 };

function DoubleRule() {
  return <div style={{ borderTop: `3px solid ${C.ink}`, borderBottom: `1px solid ${C.ink}`, height: 6 }} />;
}

/** The folio strip: section left, app name centre, page right, between rules. */
function Folio({ section, page, c }: { section: string; page: string; c: Content }) {
  return (
    <div>
      <DoubleRule />
      <div className={L} style={{ ...caps, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0 7px" }}>
        <span style={{ color: C.red }}>{section}</span>
        <span className={D} style={{ fontSize: 15, letterSpacing: 0, textTransform: "none", fontWeight: 900 }}>{c.app}</span>
        <span>{page}</span>
      </div>
      <div style={{ borderTop: `1px solid ${C.ink}` }} />
    </div>
  );
}

/** Story chrome: the progress bars are printer's rules; pause is a small ringed mark. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px 0" }}>
      <div style={{ display: "flex", gap: 3, flex: 1 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 3, background: i < at ? C.ink : "rgba(21,18,14,0.2)", position: "relative" }}>
            {i === at && <span style={{ position: "absolute", inset: 0, width: "58%", background: C.red }} />}
          </span>
        ))}
      </div>
      <span
        aria-label="Pause"
        role="img"
        style={{ width: 26, height: 26, border: `1.5px solid ${C.ink}`, borderRadius: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 3 }}
      >
        <i style={{ width: 2.5, height: 9, background: C.ink }} />
        <i style={{ width: 2.5, height: 9, background: C.ink }} />
      </span>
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
        color: C.ink,
        backgroundImage: "radial-gradient(rgba(21,18,14,0.05) 0.6px, transparent 0.7px)",
        backgroundSize: "3px 3px",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {chrome}
      <div style={{ padding: chrome ? "12px 18px 20px" : "22px 18px 20px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>{children}</div>
    </div>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return (
    <p className={L} style={{ ...caps, color: C.red, margin: 0 }}>
      {children}
    </p>
  );
}

function Jump({ children }: { children: ReactNode }) {
  return (
    <p className={L} style={{ ...caps, fontSize: 9.5, color: C.soft, margin: 0, borderTop: `1px solid ${C.ink}`, paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
      {children}
    </p>
  );
}

function Fact({ name, value, last }: { name: string; value: string; last?: boolean }) {
  return (
    <div style={{ flex: 1, padding: "0 10px", borderRight: last ? "none" : `1px solid ${C.ink}` }}>
      <p className={L} style={{ ...caps, color: C.soft, margin: 0 }}>{name}</p>
      <p className={D} style={{ fontSize: 46, lineHeight: 1, fontWeight: 800, margin: "8px 0 0", letterSpacing: "-0.02em" }}>{value}</p>
    </div>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Sheet>
      <div className={L} style={{ ...caps, display: "flex", justifyContent: "space-between", paddingBottom: 9 }}>
        <span>Late edition</span>
        <span>Vol. {c.year}</span>
      </div>
      <DoubleRule />
      <h1 className={D} style={{ fontSize: 43, fontWeight: 900, textAlign: "center", margin: "9px 0 7px", lineHeight: 1, letterSpacing: "-0.025em", whiteSpace: "nowrap" }}>
        {c.app}
      </h1>
      <div style={{ borderTop: `1px solid ${C.ink}`, borderBottom: `3px solid ${C.ink}`, height: 6 }} />
      <p className={L} style={{ ...caps, textAlign: "center", margin: "9px 0 0", color: C.soft }}>The year in your account, in one minute</p>

      <div style={{ marginTop: 34 }}>
        <Kicker>Your year in the market</Kicker>
        <h2 className={D} style={{ fontSize: 76, lineHeight: 0.92, fontWeight: 900, margin: "12px 0 0", letterSpacing: "-0.035em" }}>
          Your {c.year}, <i style={{ fontWeight: 600 }}>as a story.</i>
        </h2>
        <p style={{ fontSize: 20, lineHeight: 1.32, margin: "20px 0 0", color: C.ink }}>{c.landing.support}</p>
      </div>

      <div style={{ marginTop: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", borderTop: `1px solid ${C.ink}`, borderBottom: `1px solid ${C.ink}`, marginBottom: 20 }}>
          {[
            ["S.3", "The count"],
            ["S.4", "The calendar"],
            ["S.9", "Nov 5"],
          ].map(([page, what], i) => (
            <div key={page} style={{ padding: "10px 8px 11px", borderLeft: i ? `1px solid ${C.ink}` : "none" }}>
              <p className={L} style={{ ...caps, color: C.red, margin: 0 }}>Inside · {page}</p>
              <p className={D} style={{ fontSize: 19, fontWeight: 700, fontStyle: "italic", margin: "6px 0 0", lineHeight: 1.05 }}>{what}</p>
            </div>
          ))}
        </div>
        <div
          className={L}
          style={{ background: C.ink, color: C.paper, textAlign: "center", padding: "19px 12px", fontSize: 15, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}
        >
          {c.landing.cta} →
        </div>
        <p style={{ fontSize: 15.5, lineHeight: 1.35, fontStyle: "italic", margin: "12px 0 0", textAlign: "center", color: C.soft }}>{c.landing.trust}</p>
      </div>
    </Sheet>
  );
}

export function TradeCount({ c }: { c: Content }) {
  return (
    <Sheet chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <Folio section="Markets" page={`S.${c.story.tradeCount + 1}`} c={c} />
      <div style={{ marginTop: 26 }}>
        <Kicker>The count · your {c.year}</Kicker>
        <p className={D} style={{ fontSize: 40, fontWeight: 600, fontStyle: "italic", margin: "14px 0 0", lineHeight: 1 }}>You made</p>
        <p className={D} style={{ fontSize: 204, lineHeight: 0.84, fontWeight: 900, margin: "10px 0 0 -6px", letterSpacing: "-0.06em" }}>{c.trades.total}</p>
        <p className={D} style={{ fontSize: 72, lineHeight: 0.9, fontWeight: 900, margin: "6px 0 0", letterSpacing: "-0.03em" }}>{c.trades.unit}.</p>
      </div>

      <div style={{ marginTop: 30 }}>
        <div className={L} style={{ ...caps, display: "flex", justifyContent: "space-between", color: C.soft }}>
          <span>Buys {c.trades.buyPct}%</span>
          <span>Sells {100 - c.trades.buyPct}%</span>
        </div>
        <div style={{ display: "flex", height: 14, marginTop: 7, border: `1px solid ${C.ink}` }}>
          <span style={{ width: `${c.trades.buyPct}%`, background: C.ink }} />
          <span style={{ flex: 1, backgroundImage: `repeating-linear-gradient(135deg, ${C.ink} 0 1px, transparent 1px 4px)` }} />
        </div>
      </div>

      <div style={{ marginTop: "auto" }}>
        <div style={{ display: "flex", borderTop: `3px solid ${C.ink}`, paddingTop: 14, margin: "0 -10px 18px" }}>
          <Fact name="Buys" value={c.trades.buys} />
          <Fact name="Sells" value={c.trades.sells} />
          <Fact name="Tickers" value={c.trades.tickers} last />
        </div>
        <Jump>
          <span>Calendar, next page</span>
          <span>▸</span>
        </Jump>
      </div>
    </Sheet>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  return (
    <Sheet chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <Folio section="Calendar" page={`S.${c.story.yearPicture + 1}`} c={c} />
      <div style={{ marginTop: 22 }}>
        <Kicker>Trade days · your {c.year}</Kicker>
        <h2 className={D} style={{ fontSize: 46, lineHeight: 0.98, fontWeight: 900, margin: "10px 0 0", letterSpacing: "-0.03em" }}>
          You traded on <span style={{ color: C.red }}>{calendar.tradingDays}</span> <i style={{ fontWeight: 600 }}>days.</i>
        </h2>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", marginTop: 20, borderTop: `1px solid ${C.ink}`, borderLeft: `1px solid ${C.ink}` }}>
        {calendar.months.map((m) => (
          <div key={m.index} style={{ borderRight: `1px solid ${C.ink}`, borderBottom: `1px solid ${C.ink}`, padding: "6px 7px 8px", background: m.busiest ? C.tint : "transparent" }}>
            <p className={L} style={{ ...caps, fontSize: 9.5, display: "flex", justifyContent: "space-between", margin: 0, color: m.busiest ? C.red : C.ink }}>
              <span>{m.short}</span>
              <span style={{ fontWeight: 500 }}>{m.trades}</span>
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginTop: 6 }}>
              {Array.from({ length: m.lead }, (_, i) => (
                <span key={`l${i}`} />
              ))}
              {m.days.map((n, d) => (
                <span key={d} style={{ aspectRatio: "1", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <i
                    style={{
                      display: "block",
                      borderRadius: "50%",
                      width: n ? `${Math.min(100, 62 + 14 * n)}%` : 2.5,
                      height: n ? `${Math.min(100, 62 + 14 * n)}%` : 2.5,
                      background: n ? (m.busiest || calendar.busiestDay.iso.endsWith(`-${String(m.index + 1).padStart(2, "0")}-${String(d + 1).padStart(2, "0")}`) ? C.red : C.ink) : "rgba(21,18,14,0.38)",
                    }}
                  />
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "auto" }}>
        <div style={{ display: "flex", borderTop: `3px solid ${C.ink}`, paddingTop: 12, margin: "0 -10px 16px" }}>
          <div style={{ flex: 1, padding: "0 10px", borderRight: `1px solid ${C.ink}` }}>
            <p className={L} style={{ ...caps, color: C.soft, margin: 0 }}>Busiest month</p>
            <p className={D} style={{ fontSize: 38, lineHeight: 1, fontWeight: 800, margin: "7px 0 0", color: C.red, letterSpacing: "-0.02em" }}>{calendar.busiestMonth.name}</p>
            <p style={{ fontSize: 16, margin: "4px 0 0", fontStyle: "italic" }}>{calendar.busiestMonth.trades} trades</p>
          </div>
          <div style={{ flex: 1, padding: "0 10px" }}>
            <p className={L} style={{ ...caps, color: C.soft, margin: 0 }}>Busiest day</p>
            <p className={D} style={{ fontSize: 38, lineHeight: 1, fontWeight: 800, margin: "7px 0 0", letterSpacing: "-0.02em" }}>{calendar.busiestDay.label}</p>
            <p style={{ fontSize: 16, margin: "4px 0 0", fontStyle: "italic" }}>{calendar.busiestDay.trades} trades</p>
          </div>
        </div>
        <Jump>
          <span>One dot, one trade day</span>
          <span>▸</span>
        </Jump>
      </div>
    </Sheet>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  return (
    <Sheet chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <Folio section="The big day" page={`S.${c.story.nov5 + 1}`} c={c} />
      <div style={{ marginTop: 22 }}>
        <Kicker>
          {nov5.date} · {nov5.title}
        </Kicker>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 16, marginTop: 30 }}>
          <p className={D} style={{ fontSize: 236, lineHeight: 0.8, fontWeight: 900, margin: "0 0 0 -4px", letterSpacing: "-0.05em", color: C.red }}>{nov5.count}</p>
          <div style={{ paddingBottom: 10 }}>
            <p className={D} style={{ fontSize: 30, lineHeight: 1.02, fontWeight: 600, fontStyle: "italic", margin: 0 }}>
              On {nov5.date},
              <br />
              you made
            </p>
            <p className={D} style={{ fontSize: 72, lineHeight: 0.9, fontWeight: 900, margin: "6px 0 0", letterSpacing: "-0.03em" }}>{nov5.verb}.</p>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", marginTop: 24, borderTop: `1px solid ${C.ink}`, borderBottom: `1px solid ${C.ink}` }}>
        {nov5.tickers.map((t, i) => (
          <span key={t} className={L} style={{ flex: 1, textAlign: "center", padding: "11px 0", fontSize: 21, fontWeight: 800, letterSpacing: "0.06em", borderLeft: i ? `1px solid ${C.ink}` : "none" }}>
            {t}
          </span>
        ))}
      </div>

      <p style={{ fontSize: 23, lineHeight: 1.3, margin: "22px 0 0" }}>
        <span className={D} style={{ float: "left", fontSize: 66, lineHeight: 0.82, fontWeight: 900, padding: "4px 8px 0 0" }}>{nov5.fact.charAt(0)}</span>
        {nov5.fact.slice(1)}
      </p>

      <div style={{ marginTop: "auto" }}>
        <div style={{ border: `1px solid ${C.ink}`, background: C.tint, padding: "12px 14px 14px", marginBottom: 16 }}>
          <p className={L} style={{ ...caps, margin: 0, color: C.red }}>For the record</p>
          <p style={{ fontSize: 19, lineHeight: 1.25, margin: "8px 0 0", fontStyle: "italic" }}>{nov5.said}</p>
          <p className={D} style={{ fontSize: 25, lineHeight: 1.08, margin: "4px 0 0", fontWeight: 800 }}>{nov5.did}</p>
        </div>
        <Jump>
          <span>From your quiz answers</span>
          <span>▸</span>
        </Jump>
      </div>
    </Sheet>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Sheet chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <Folio section="Profile" page={`S.${c.story.finale + 1}`} c={c} />
      <div style={{ marginTop: 24 }}>
        <Kicker>Your archetype · your {c.year}</Kicker>
        <h2 className={D} style={{ fontSize: 86, lineHeight: 0.88, fontWeight: 900, margin: "12px 0 0", letterSpacing: "-0.04em" }}>
          {finale.words.map((w, i) => (
            <span key={i} style={{ display: "block", fontStyle: i === finale.words.length - 1 ? "italic" : "normal", color: i === finale.words.length - 1 ? C.red : C.ink }}>
              {w}
            </span>
          ))}
        </h2>
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: 26, borderTop: `1px solid ${C.ink}`, paddingTop: 16 }}>
        <span className={D} aria-hidden style={{ fontSize: 84, lineHeight: 0.7, fontWeight: 900, color: C.red, paddingTop: 10 }}>“</span>
        <blockquote style={{ fontSize: 21, lineHeight: 1.3, margin: 0, fontStyle: "italic" }}>{finale.roast}</blockquote>
      </div>

      <div style={{ marginTop: "auto" }}>
        <div style={{ display: "flex", borderTop: `3px solid ${C.ink}`, paddingTop: 14, margin: "0 -10px 18px" }}>
          {finale.stats.map((s, i) => (
            <div key={s.label} style={{ flex: 1, padding: "0 10px", borderRight: i < finale.stats.length - 1 ? `1px solid ${C.ink}` : "none" }}>
              <p className={L} style={{ ...caps, color: C.soft, margin: 0 }}>{s.label}</p>
              <p className={D} style={{ fontSize: 38, lineHeight: 1, fontWeight: 800, margin: "8px 0 0", letterSpacing: "-0.02em" }}>{s.value}</p>
            </div>
          ))}
        </div>
        <Jump>
          <span>Final edition</span>
          <span>■</span>
        </Jump>
      </div>
    </Sheet>
  );
}

export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Sheet height={693}>
      <DoubleRule />
      <h1 className={D} style={{ fontSize: 30, fontWeight: 900, textAlign: "center", margin: "7px 0 6px", lineHeight: 1, letterSpacing: "-0.02em" }}>{c.app}</h1>
      <div style={{ borderTop: `1px solid ${C.ink}`, borderBottom: `3px solid ${C.ink}`, height: 6 }} />

      <div style={{ marginTop: 20 }}>
        <Kicker>My {c.year} archetype</Kicker>
        <h2 className={D} style={{ fontSize: 80, lineHeight: 0.88, fontWeight: 900, margin: "10px 0 0", letterSpacing: "-0.04em" }}>
          {card.words.slice(0, -1).join(" ")}{" "}
          <i style={{ color: C.red }}>{card.words[card.words.length - 1]}</i>
        </h2>
        <p style={{ fontSize: 19.5, lineHeight: 1.3, margin: "16px 0 0", fontStyle: "italic" }}>“{card.roast}”</p>
      </div>

      <div style={{ marginTop: "auto", paddingBottom: 14 }}>
        <p className={L} style={{ ...caps, color: C.soft, margin: "0 0 8px" }}>Trades by month</p>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 54 }}>
          {c.calendar.months.map((m) => (
            <span key={m.index} style={{ flex: 1, height: `${Math.max(4, (m.trades / c.calendar.maxPerMonth) * 100)}%`, background: m.busiest ? C.red : C.ink }} />
          ))}
        </div>
        <div className={L} style={{ display: "flex", gap: 4, marginTop: 4, fontSize: 9.5, fontWeight: 600, color: C.soft }}>
          {c.calendar.months.map((m) => (
            <span key={m.index} style={{ flex: 1, textAlign: "center", color: m.busiest ? C.red : C.soft }}>{m.short.charAt(0)}</span>
          ))}
        </div>
      </div>

      <div>
        <div style={{ display: "flex", borderTop: `3px solid ${C.ink}`, borderBottom: `1px solid ${C.ink}`, padding: "12px 0", margin: "0 0 0" }}>
          <div style={{ flex: "0 0 100px", paddingRight: 10, borderRight: `1px solid ${C.ink}` }}>
            <p className={L} style={{ ...caps, color: C.soft, margin: 0 }}>Trades</p>
            <p className={D} style={{ fontSize: 50, lineHeight: 0.95, fontWeight: 900, margin: "6px 0 0", letterSpacing: "-0.03em" }}>{card.trades}</p>
          </div>
          <div style={{ flex: 1, padding: "0 10px", borderRight: `1px solid ${C.ink}` }}>
            <p className={L} style={{ ...caps, color: C.soft, margin: 0 }}>Top tickers</p>
            <p className={L} style={{ fontSize: 17, lineHeight: 1.22, fontWeight: 800, letterSpacing: "0.05em", margin: "7px 0 0" }}>
              {card.tickers.map((t, i) => (
                <span key={t} style={{ display: "block" }}>
                  <span style={{ color: C.red, fontWeight: 500 }}>{i + 1}</span> {t}
                </span>
              ))}
            </p>
          </div>
          <div style={{ flex: "0 0 128px", paddingLeft: 10 }}>
            <p className={L} style={{ ...caps, color: C.soft, margin: 0 }}>Busiest month</p>
            <p className={D} style={{ fontSize: 27, lineHeight: 1, fontWeight: 800, fontStyle: "italic", margin: "9px 0 0" }}>{card.busiestMonth}</p>
          </div>
        </div>
        <p className={L} style={{ ...caps, display: "flex", justifyContent: "space-between", margin: "11px 0 0" }}>
          <span>Make yours</span>
          <span style={{ textTransform: "none", letterSpacing: "0.04em", fontSize: 12 }}>{card.address}</span>
        </p>
      </div>
    </Sheet>
  );
}
