import type { CSSProperties, ReactNode } from "react";
import { nameSize, type FinaleContent, type LabContent } from "./content";
import "./styles.css";

/**
 * r2 v01 Catalogue Plate. A page of the exhibition catalogue on the Swiss
 * grid: a numbered plate drawn flat from the data, a serif caption, grotesk
 * tables on the columns, and one orange square on the fact that matters.
 */

type C = { c: LabContent };

const pad2 = (n: number) => String(n).padStart(2, "0");

function Grid() {
  return (
    <div className="r2v01-grid" aria-hidden>
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} style={{ left: `calc(24px + ${i} * (100% - 48px) / 6)` }} />
      ))}
    </div>
  );
}

function Mark({ className = "" }: { className?: string }) {
  return <span className={`r2v01-mark ${className}`} aria-hidden />;
}

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="r2v01-chrome">
      <div className="r2v01-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <div className="r2v01-chrome-row">
        <span>
          Pl. {pad2(current + 1)} / {pad2(total)}
        </span>
        <button type="button" aria-label="Pause" className="r2v01-pause">
          <i />
          <i />
          Pause
        </button>
      </div>
    </div>
  );
}

function Screen({ children, story }: { children: ReactNode; story?: { total: number; current: number } }) {
  return (
    <div className="r2v01 r2v01-screen">
      <Grid />
      {story && <Chrome {...story} />}
      <div className={`r2v01-content ${story ? "has-chrome" : ""}`}>{children}</div>
    </div>
  );
}

/** A flat plate: hairline border, white field, the drawing inside. */
function Plate({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`r2v01-plate ${className}`}>{children}</div>;
}

function Caption({ no, title, detail }: { no: string; title: ReactNode; detail?: string }) {
  return (
    <div className="r2v01-caption">
      <span className="r2v01-no">{no}</span>
      <div>
        <p className="r2v01-ctitle">{title}</p>
        {detail && <p className="r2v01-small">{detail}</p>}
      </div>
    </div>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen>
      <header className="r2v01-top">
        <span className="r2v01-brand">{c.appName}</span>
        <span className="r2v01-small">{c.recapYear}</span>
      </header>
      <h1 className="r2v01-h1">
        Your {c.recapYear},
        <br />
        <i>as a story.</i>
        <Mark className="r2v01-mark-inline" />
      </h1>
      <p className="r2v01-body">{c.landing.sentence}</p>
      <div className="r2v01-landing-plate">
        <Plate className="r2v01-plate-sm">
          <Mark className="r2v01-mark-center" />
        </Plate>
        <Caption no="Pl. 1" title={<i>Untitled (your year)</i>} detail={`${c.recapYear}. Drawn from your trades once you connect.`} />
      </div>
      <div className="r2v01-cta">
        <a className="r2v01-button" href="#connect">
          {c.landing.button}
          <span aria-hidden>→</span>
        </a>
        <p className="r2v01-small">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <Plate>
        <div className="r2v01-marks">
          {Array.from({ length: t.total }, (_, i) => (
            <i key={i} className={i < t.buys ? "is-buy" : ""} />
          ))}
        </div>
      </Plate>
      <Caption no={`Pl. ${c.story.tradeCount + 1}`} title={<i>One square per trade</i>} detail="Filled for a buy, open for a sell." />
      <p className="r2v01-lead">{t.lead}</p>
      <p className="r2v01-hero">
        {t.totalText}
        <Mark className="r2v01-mark-hero" />
        <i className="r2v01-unit"> {t.unit}</i>
      </p>
      <div className="r2v01-table">
        {t.stats.map((s) => (
          <div key={s.label}>
            <p className="r2v01-small">{s.label}</p>
            <p className="r2v01-num">{s.value}</p>
          </div>
        ))}
      </div>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }}>
      <p className="r2v01-lead">You traded on</p>
      <p className="r2v01-h2">
        {y.tradingDays} <i>days.</i>
      </p>
      <Plate className="r2v01-plate-cal">
        <div className="r2v01-cal">
          {y.months.map((m) => (
            <div key={m.index} className={m.busiest ? "is-busiest" : ""}>
              <p>{m.short}</p>
              <div className="r2v01-days">
                {Array.from({ length: m.leadMon }, (_, i) => (
                  <span key={`l${i}`} className="is-blank" />
                ))}
                {m.days.map((d) => (
                  <span key={d.iso} className={d.iso === y.busiestDay.iso ? "is-top" : d.trades > 0 ? "is-trade" : d.covered ? "" : "is-blank"} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Plate>
      <Caption no={`Pl. ${c.story.yearPicture + 1}`} title={<i>Calendar of trade days</i>} detail="Monday first. The orange square is the busiest day." />
      <div className="r2v01-table r2v01-table-2">
        <div>
          <p className="r2v01-small">Busiest month</p>
          <p className="r2v01-num">{y.busiestMonth.name}</p>
          <p className="r2v01-small">{y.busiestMonth.detail}</p>
        </div>
        <div>
          <p className="r2v01-small">Busiest day</p>
          <p className="r2v01-num">{y.busiestDay.label}</p>
          <p className="r2v01-small">{y.busiestDay.detail}</p>
        </div>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <p className="r2v01-small r2v01-eyebrow">{n.eyebrow}</p>
      <p className="r2v01-lead">{n.lead}</p>
      <p className="r2v01-hero r2v01-hero-xl">
        {n.countText}
        <Mark className="r2v01-mark-hero" />
        <i className="r2v01-unit"> {n.unit}</i>
      </p>
      <Plate className="r2v01-plate-list">
        {n.tickers.map((t) => (
          <p key={t}>
            <span>{t}</span>
            <span className="r2v01-small">{n.action === "bought" ? "Buy" : n.action === "sold" ? "Sell" : "Trade"}</span>
          </p>
        ))}
      </Plate>
      <Caption no={`Pl. ${c.story.nov5 + 1}`} title={<i>{n.title ?? n.date}</i>} detail={n.fact ?? undefined} />
      {n.said && (
        <div className="r2v01-note">
          <p className="r2v01-small r2v01-note-head">
            <span>{n.quizLabel}</span>
            <span className="r2v01-verdict">
              <Mark className="r2v01-mark-sm" />
              {n.stamp}
            </span>
          </p>
          <p className="r2v01-said">{n.said}</p>
          <p className="r2v01-did">{n.did}</p>
        </div>
      )}
    </Screen>
  );
}

export function Finale({ c, f }: C & { f: FinaleContent }) {
  const size = nameSize(f.name, { max: 74, min: 44, width: 300, em: 0.42 });
  return (
    <Screen story={f.story}>
      <p className="r2v01-small r2v01-eyebrow">{f.eyebrow}</p>
      <Plate className="r2v01-plate-name">
        <p className="r2v01-name" style={{ fontSize: size }}>
          {f.name}
        </p>
        <Mark className="r2v01-mark-corner" />
      </Plate>
      <Caption no={`Pl. ${f.story.current + 1}`} title={<i>{f.name}</i>} detail={`${c.recapYear}. Portrait of a year, from the ${f.mode === "trades" ? "trades" : "holdings"}.`} />
      <p className="r2v01-roast">{f.roast}</p>
      <div className="r2v01-table r2v01-table-end">
        {f.stats.map((s) => (
          <div key={s.label}>
            <p className="r2v01-small">{s.label}</p>
            <p className="r2v01-num">{s.value}</p>
          </div>
        ))}
      </div>
      <p className="r2v01-small r2v01-sample">{f.sample}</p>
    </Screen>
  );
}

/* --- Share card: inline styles, flex only, solid fills and borders, so the image renderer can draw it. --- */

const K = { ground: "#F4F3EF", paper: "#FCFCFA", ink: "#141414", grey: "#5E5C57", hair: "#D9D7D0", orange: "#FF5A1F" };
const serif: CSSProperties = { fontFamily: "var(--r2v01-display), Georgia, serif", fontWeight: 400 };
const sans: CSSProperties = { fontFamily: "var(--r2v01-text), Arial, sans-serif" };
const small: CSSProperties = { ...sans, fontSize: 11.5, color: K.grey, letterSpacing: 0.2 };

export function ShareCard({ c }: C) {
  const k = c.card;
  const size = nameSize(k.archetype, { max: 64, min: 40, width: 290, em: 0.42 });
  return (
    <div style={{ width: 390, height: 693, background: K.ground, color: K.ink, display: "flex", flexDirection: "column", padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: `1px solid ${K.ink}`, paddingBottom: 10 }}>
        <span style={{ ...sans, fontSize: 15, fontWeight: 600 }}>{c.appName}</span>
        <span style={small}>{k.coverageLabel ?? `My ${k.year} archetype`}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", marginTop: 22, height: 250, background: K.paper, border: `1px solid ${K.ink}`, padding: 20, position: "relative" }}>
        <span style={{ ...serif, fontSize: size, lineHeight: 0.95, letterSpacing: -0.5 }}>{k.archetype}</span>
        <div style={{ position: "absolute", top: 18, right: 18, width: 14, height: 14, background: K.orange }} />
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
        <span style={{ ...sans, fontSize: 11.5, color: K.grey, width: 40, flexShrink: 0 }}>Pl. 1</span>
        <span style={{ ...serif, fontSize: 18, fontStyle: "italic", lineHeight: 1.2 }}>Portrait of a year, from the trades</span>
      </div>
      <p style={{ ...sans, fontSize: 15, lineHeight: 1.42, margin: "14px 0 0 52px" }}>{k.roast}</p>
      <div style={{ display: "flex", marginTop: "auto", borderTop: `1px solid ${K.ink}`, paddingTop: 10 }}>
        <div style={{ display: "flex", flexDirection: "column", width: "33%" }}>
          <span style={small}>Trades</span>
          <span style={{ ...serif, fontSize: 34, lineHeight: 1.05 }}>{k.tradesText}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: "33%" }}>
          <span style={small}>Busiest month</span>
          <span style={{ ...serif, fontSize: 34, lineHeight: 1.05 }}>{k.busiestShort}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: "34%" }}>
          <span style={small}>Top three</span>
          <span style={{ ...sans, fontSize: 14, fontWeight: 600, lineHeight: 1.3, marginTop: 4 }}>{k.tickers.join(" ")}</span>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, borderTop: `1px solid ${K.hair}`, paddingTop: 8 }}>
        <span style={small}>Make yours</span>
        <span style={{ ...small, color: K.ink, fontWeight: 600 }}>{c.address}</span>
      </div>
    </div>
  );
}
