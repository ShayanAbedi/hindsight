import type { CSSProperties, ReactNode } from "react";
import { nameSize, type FinaleContent, type LabContent } from "./content";
import "./styles.css";

/**
 * r2 v02 Annual Report. The year set like a careful annual report: running
 * heads, numbered sections, statement tables, small charts and footnotes.
 * One green figure per screen carries the accent.
 */

type C = { c: LabContent };

function Chrome({ c, total, current, section }: C & { total: number; current: number; section: string }) {
  return (
    <div className="r2v02-chrome">
      <div className="r2v02-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <div className="r2v02-runhead">
        <span>
          {c.appName} · Annual report {c.recapYear}
        </span>
        <span className="r2v02-runhead-right">
          <span>p. {current + 1}</span>
          <button type="button" aria-label="Pause" className="r2v02-pause">
            <i />
            <i />
          </button>
        </span>
      </div>
      <p className="r2v02-section">{section}</p>
    </div>
  );
}

function Screen({ children, chrome }: { children: ReactNode; chrome?: ReactNode }) {
  return (
    <div className="r2v02 r2v02-screen">
      {chrome}
      <div className={`r2v02-content ${chrome ? "has-chrome" : ""}`}>{children}</div>
    </div>
  );
}

function Row({ k, v, note, strong }: { k: ReactNode; v: ReactNode; note?: ReactNode; strong?: boolean }) {
  return (
    <div className={`r2v02-row ${strong ? "is-total" : ""}`}>
      <span>{k}</span>
      {note != null && <span className="r2v02-row-note">{note}</span>}
      <span className="r2v02-fig">{v}</span>
    </div>
  );
}

function Bars({ values, label, highlight }: { values: number[]; label: string; highlight?: number }) {
  const max = Math.max(1, ...values);
  return (
    <figure className="r2v02-chart">
      <figcaption className="r2v02-meta">{label}</figcaption>
      <div className="r2v02-bars">
        {values.map((v, i) => (
          <div key={i}>
            <span className={i === highlight ? "is-hi" : ""} style={{ height: `${(v / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="r2v02-bars-axis">
        {["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"].map((m, i) => (
          <span key={i}>{m}</span>
        ))}
      </div>
    </figure>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen>
      <header className="r2v02-cover-head">
        <span>{c.appName}</span>
        <span>Annual report {c.recapYear}</span>
      </header>
      <p className="r2v02-meta r2v02-kicker">{c.landing.kicker}</p>
      <h1 className="r2v02-h1">{c.landing.headline}</h1>
      <p className="r2v02-body">{c.landing.sentence}</p>
      <div className="r2v02-contents">
        <p className="r2v02-meta">Contents</p>
        <Row k="1. Trading activity" v="" />
        <Row k="2. Calendar" v="" />
        <Row k="3. The ticker you couldn't quit" v="" />
        <Row k="4. What you did on Nov 5" v="" />
        <Row k="5. Archetype" v="" />
      </div>
      <div className="r2v02-cta">
        <a className="r2v02-button" href="#connect">
          <span>
            {c.landing.button}
            <sup>1</sup>
          </span>
          <span aria-hidden>→</span>
        </a>
        <p className="r2v02-foot">
          <sup>1</sup> {c.landing.readOnly}
        </p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen chrome={<Chrome c={c} total={c.story.total} current={c.story.tradeCount} section="1. Trading activity" />}>
      <p className="r2v02-meta">{t.lead} · {c.period}</p>
      <p className="r2v02-key">
        {t.totalText}
        <span>{t.unit.replace(".", "")}</span>
      </p>
      <div className="r2v02-table">
        <div className="r2v02-row is-head">
          <span>Statement of trades</span>
          <span className="r2v02-row-note">Share</span>
          <span className="r2v02-fig">Count</span>
        </div>
        <Row k="Buys" note={`${t.buyPct}%`} v={t.buys} />
        <Row k="Sells" note={`${100 - t.buyPct}%`} v={t.sells} />
        <Row k={<>Total trades<sup>1</sup></>} note="100%" v={t.totalText} strong />
        <Row k="Tickers traded" v={t.tickers} />
      </div>
      <Bars values={c.card.monthly} label="Trades by month" />
      <p className="r2v02-foot r2v02-foot-end">
        <sup>1</sup> Buys and sells you placed, options included. Dividend reinvestments and transfers are not trades.
      </p>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  const days = y.months.flatMap((m) => m.days);
  const lead = y.months[0].leadMon;
  const weeks = Math.ceil((days.length + lead) / 7);
  const firstCol = y.months.map((m) => Math.floor((days.findIndex((d) => d.iso === m.days[0].iso) + lead) / 7));
  const perDay = c.trades.total / Math.max(1, y.tradingDays);
  return (
    <Screen chrome={<Chrome c={c} total={c.story.total} current={c.story.yearPicture} section="2. Calendar" />}>
      <h2 className="r2v02-h2">
        You traded on <em>{y.tradingDays}</em> days.
      </h2>
      <figure className="r2v02-heat">
        <figcaption className="r2v02-meta">Trade days by week, Monday at top</figcaption>
        <div className="r2v02-heat-months">
          {y.months.map((m, i) => (
            <span key={m.index} style={{ left: `${(firstCol[i] / weeks) * 100}%` }}>
              {m.short.charAt(0)}
            </span>
          ))}
        </div>
        <div className="r2v02-heat-grid" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}>
          {Array.from({ length: lead }, (_, i) => (
            <span key={`l${i}`} className="is-blank" />
          ))}
          {days.map((d) => (
            <span
              key={d.iso}
              className={d.iso === y.busiestDay.iso ? "is-top" : d.trades > 1 ? "is-2" : d.trades > 0 ? "is-1" : d.covered ? "" : "is-out"}
            />
          ))}
        </div>
        <p className="r2v02-heat-key r2v02-meta">
          <span className="is-1" /> 1 trade <span className="is-2" /> 2 or more <span className="is-top" /> busiest day
        </p>
      </figure>
      <div className="r2v02-table">
        <Row k="Busiest month" note={y.busiestMonth.detail} v={y.busiestMonth.name} />
        <Row k="Busiest day" note={y.busiestDay.detail} v={y.busiestDay.label} />
        <Row k="Trade days" v={y.tradingDays} />
        <Row k="Trades per trade day" v={perDay.toFixed(1)} />
      </div>
      <Bars values={c.card.monthly} label="Trades by month" highlight={y.busiestMonth.index} />
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen chrome={<Chrome c={c} total={c.story.total} current={c.story.nov5} section={`4. ${n.date}`} />}>
      <p className="r2v02-meta">{n.eyebrow}</p>
      <p className="r2v02-key">
        {n.countText}
        <span>
          {n.unit.replace(".", "")}
          <sup>2</sup>
        </span>
      </p>
      <div className="r2v02-table">
        <div className="r2v02-row is-head">
          <span>Trades that day</span>
          <span className="r2v02-fig">Side</span>
        </div>
        {n.tickers.map((t) => (
          <Row key={t} k={<span className="r2v02-ticker">{t}</span>} v={n.action === "bought" ? "Buy" : n.action === "sold" ? "Sell" : "Trade"} />
        ))}
      </div>
      {n.said && (
        <div className="r2v02-table r2v02-recon">
          <div className="r2v02-row is-head">
            <span>Reconciliation with your quiz</span>
          </div>
          <div className="r2v02-recon-row">
            <span className="r2v02-meta">Stated</span>
            <span>{n.said}</span>
          </div>
          <div className="r2v02-recon-row">
            <span className="r2v02-meta">Recorded</span>
            <span className="is-strong">{n.did}</span>
          </div>
          <div className="r2v02-recon-row is-result">
            <span className="r2v02-meta">Result</span>
            <span>{n.stamp}</span>
          </div>
        </div>
      )}
      {n.fact && (
        <p className="r2v02-foot r2v02-foot-end">
          <sup>2</sup> {n.fact}
        </p>
      )}
    </Screen>
  );
}

export function Finale({ c, f }: C & { f: FinaleContent }) {
  const size = nameSize(f.name, { max: 52, min: 36, width: 340, em: 0.55 });
  return (
    <Screen chrome={<Chrome c={c} total={f.story.total} current={f.story.current} section="5. Archetype" />}>
      <p className="r2v02-meta">{f.eyebrow}</p>
      <h2 className="r2v02-name" style={{ fontSize: size }}>
        {f.name}
      </h2>
      <div className="r2v02-opinion">
        <p className="r2v02-meta">Note from the auditor</p>
        <p className="r2v02-roast">{f.roast}</p>
      </div>
      <div className="r2v02-table r2v02-table-end">
        <div className="r2v02-row is-head">
          <span>Key figures</span>
        </div>
        {f.stats.map((s) => (
          <Row key={s.label} k={s.label} v={s.mono ? <span className="r2v02-ticker">{s.value}</span> : s.value} />
        ))}
      </div>
      <p className="r2v02-foot">{f.sample}. Figures are counts, never amounts.</p>
    </Screen>
  );
}

/* --- Share card: inline styles, flex only, solid fills and borders, so the image renderer can draw it. --- */

const K = { ground: "#FFFFFF", ink: "#111418", grey: "#5C636B", hair: "#DDE1E4", green: "#0A6B4A" };
const sans: CSSProperties = { fontFamily: "var(--r2v02-display), Arial, sans-serif" };
const mono: CSSProperties = { fontFamily: "var(--r2v02-text), ui-monospace, monospace" };
const meta: CSSProperties = { ...mono, fontSize: 11, color: K.grey, letterSpacing: 0.3, textTransform: "uppercase" };

function CardRow({ k, v, last }: { k: string; v: string; last?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "9px 0", borderBottom: `1px solid ${last ? K.ink : K.hair}` }}>
      <span style={{ ...sans, fontSize: 14, color: K.grey }}>{k}</span>
      <span style={{ ...sans, fontSize: 20, fontWeight: 600 }}>{v}</span>
    </div>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  const size = nameSize(k.archetype, { max: 50, min: 34, width: 330, em: 0.55 });
  return (
    <div style={{ width: 390, height: 693, background: K.ground, color: K.ink, display: "flex", flexDirection: "column", padding: "26px 26px 22px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${K.ink}`, paddingBottom: 8 }}>
        <span style={{ ...sans, fontSize: 14, fontWeight: 600 }}>{c.appName}</span>
        <span style={meta}>{k.coverageLabel ?? `Annual report ${k.year}`}</span>
      </div>
      <span style={{ ...meta, marginTop: 40 }}>Archetype</span>
      <span style={{ ...sans, fontSize: size, fontWeight: 600, lineHeight: 1, letterSpacing: -1, color: K.green, marginTop: 6 }}>{k.archetype}</span>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 26, borderLeft: `2px solid ${K.ink}`, paddingLeft: 14 }}>
        <span style={meta}>Note from the auditor</span>
        <span style={{ ...sans, fontSize: 16, lineHeight: 1.45, marginTop: 6 }}>{k.roast}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", borderTop: `2px solid ${K.ink}` }}>
        <CardRow k="Trades" v={k.tradesText} />
        <CardRow k="Busiest month" v={k.busiestMonth ?? ""} />
        <CardRow k="Top tickers" v={k.tickers.join("  ")} last />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}>
        <span style={meta}>Make yours</span>
        <span style={{ ...meta, color: K.ink }}>{c.address}</span>
      </div>
    </div>
  );
}
