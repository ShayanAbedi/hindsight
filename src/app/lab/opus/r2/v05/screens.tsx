import type { CSSProperties, ReactNode } from "react";
import { nameSize, type FinaleContent, type LabContent } from "./content";
import "./styles.css";

/**
 * r2 v05 After Hours. The gallery after closing: a charcoal wall, each piece
 * framed in a warm light outline with no shadow, a placard beneath, and a
 * single brass mark. The dark boundary of the quiet, institutional territory.
 */

type C = { c: LabContent };

const pad2 = (n: number) => String(n).padStart(2, "0");

function Brass({ className = "" }: { className?: string }) {
  return <span className={`r2v05-brass ${className}`} aria-hidden />;
}

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="r2v05-chrome">
      <div className="r2v05-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <div className="r2v05-chrome-row">
        <span>
          No. {pad2(current + 1)} of {pad2(total)}
        </span>
        <button type="button" aria-label="Pause" className="r2v05-pause">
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
    <div className="r2v05 r2v05-screen">
      {story && <Chrome {...story} />}
      <div className={`r2v05-content ${story ? "has-chrome" : ""}`}>{children}</div>
    </div>
  );
}

/** A frame drawn in light: an outer rule, a mat line, the piece inside. */
function Frame({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`r2v05-frame ${className}`}>
      <div className="r2v05-mat">{children}</div>
    </div>
  );
}

function Placard({ title, detail, children }: { title: ReactNode; detail?: ReactNode; children?: ReactNode }) {
  return (
    <div className="r2v05-placard">
      <p className="r2v05-ptitle">{title}</p>
      {detail && <p className="r2v05-small">{detail}</p>}
      {children}
    </div>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen>
      <header className="r2v05-top">
        <span>{c.appName}</span>
        <span>{c.recapYear}</span>
      </header>
      <h1 className="r2v05-h1">
        Your {c.recapYear},
        <br />
        <i>as a story.</i>
      </h1>
      <p className="r2v05-body">{c.landing.sentence}</p>
      <div className="r2v05-landing-piece">
        <Frame className="r2v05-frame-sm">
          <Brass className="r2v05-brass-center" />
        </Frame>
        <Placard title={<i>Untitled (your year)</i>} detail={`${c.recapYear}. Hangs here once you connect.`} />
      </div>
      <div className="r2v05-cta">
        <a className="r2v05-button" href="#connect">
          {c.landing.button}
          <span aria-hidden>→</span>
        </a>
        <p className="r2v05-small">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <Frame className="r2v05-frame-wide">
        <div className="r2v05-strokes">
          {Array.from({ length: t.total }, (_, i) => (
            <i key={i} className={i < t.buys ? "is-buy" : ""} />
          ))}
        </div>
      </Frame>
      <p className="r2v05-lead">{t.lead}</p>
      <p className="r2v05-hero">
        {t.totalText}
        <i className="r2v05-unit"> {t.unit}</i>
      </p>
      <Placard title={<i>One stroke per trade</i>} detail={`${c.recapYear}. Full strokes are buys, broken strokes sells.`}>
        <div className="r2v05-stats">
          {t.stats.map((s, i) => (
            <p key={s.label}>
              <span className="r2v05-stat">
                {s.value}
                {i === 0 && <Brass className="r2v05-brass-sm" />}
              </span>
              <span className="r2v05-small">{s.label}</span>
            </p>
          ))}
        </div>
      </Placard>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }}>
      <p className="r2v05-lead">You traded on</p>
      <p className="r2v05-h2">
        {y.tradingDays} <i>days.</i>
      </p>
      <Frame className="r2v05-frame-cal">
        <div className="r2v05-cal">
          {y.months.map((m) => (
            <div key={m.index} className={m.busiest ? "is-busiest" : ""}>
              <p>{m.name}</p>
              <div className="r2v05-days">
                {Array.from({ length: m.lead }, (_, i) => (
                  <span key={`l${i}`} className="is-blank" />
                ))}
                {m.days.map((d) => (
                  <span key={d.iso} className={d.iso === y.busiestDay.iso ? "is-top" : d.trades > 0 ? "is-trade" : d.covered ? "" : "is-blank"} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Frame>
      <Placard title={<i>Calendar, after hours</i>} detail={`${c.recapYear}. One light per trade day; brass marks the busiest.`}>
        <div className="r2v05-stats r2v05-stats-2">
          <p>
            <span className="r2v05-small">Busiest month</span>
            <span className="r2v05-stat">{y.busiestMonth.name}</span>
            <span className="r2v05-small">{y.busiestMonth.detail}</span>
          </p>
          <p>
            <span className="r2v05-small">Busiest day</span>
            <span className="r2v05-stat is-brass">{y.busiestDay.label}</span>
            <span className="r2v05-small">{y.busiestDay.detail}</span>
          </p>
        </div>
      </Placard>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <p className="r2v05-lead">{n.lead}</p>
      <p className="r2v05-hero r2v05-hero-xl">
        {n.countText}
        <i className="r2v05-unit"> {n.unit}</i>
      </p>
      <Frame className="r2v05-frame-tickers">
        <div className="r2v05-tickers">
          {n.tickers.map((t, i) => (
            <p key={t}>
              <span>{t}</span>
              {i === 0 && <Brass className="r2v05-brass-sm" />}
            </p>
          ))}
        </div>
      </Frame>
      <Placard title={<i>{n.title ?? n.date}</i>} detail={`${n.date}, ${c.recapYear}. ${n.tickers.length} tickers, all ${n.action === "bought" ? "bought" : n.action === "sold" ? "sold" : "traded"}.`}>
        {n.fact && <p className="r2v05-pbody">{n.fact}</p>}
        {n.said && (
          <p className="r2v05-pbody r2v05-quiz">
            <span className="r2v05-small">{n.said}</span>
            <br />
            {n.did} <span className="r2v05-verdict">{n.stamp}</span>
          </p>
        )}
      </Placard>
    </Screen>
  );
}

export function Finale({ c, f }: C & { f: FinaleContent }) {
  const size = nameSize(f.name, { max: 62, min: 38, width: 270, em: 0.5 });
  return (
    <Screen story={f.story}>
      <p className="r2v05-small">{f.eyebrow}</p>
      <Frame className="r2v05-frame-name">
        <p className="r2v05-name" style={{ fontSize: size }}>
          {f.name}
        </p>
        <Brass className="r2v05-brass-corner" />
      </Frame>
      <Placard title={<i>{f.name}</i>} detail={`${c.recapYear}. Portrait of a year, from the ${f.mode === "trades" ? "trades" : "holdings"}.`}>
        <p className="r2v05-pbody r2v05-roast">{f.roast}</p>
      </Placard>
      <div className="r2v05-stats r2v05-stats-end">
        {f.stats.map((s) => (
          <p key={s.label}>
            <span className="r2v05-stat">{s.value}</span>
            <span className="r2v05-small">{s.label}</span>
          </p>
        ))}
      </div>
      <p className="r2v05-small r2v05-sample">{f.sample}</p>
    </Screen>
  );
}

/* --- Share card: inline styles, flex only, solid fills and borders, so the image renderer can draw it. --- */

const K = { wall: "#1B1B19", panel: "#232321", light: "#EDE9E1", grey: "#A19C92", mat: "#57554F", brass: "#C9A45C" };
const serif: CSSProperties = { fontFamily: "var(--r2v05-display), Didot, Georgia, serif", fontVariationSettings: '"opsz" 18' };
const sans: CSSProperties = { fontFamily: "var(--r2v05-text), Arial, sans-serif" };

export function ShareCard({ c }: C) {
  const k = c.card;
  const size = nameSize(k.archetype, { max: 56, min: 36, width: 270, em: 0.5 });
  return (
    <div style={{ width: 390, height: 693, background: K.wall, color: K.light, display: "flex", flexDirection: "column", padding: "26px 28px 22px" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ ...sans, fontSize: 13, fontWeight: 600 }}>{c.appName}</span>
        <span style={{ ...sans, fontSize: 13, color: K.grey }}>{k.coverageLabel ?? `My ${k.year} archetype`}</span>
      </div>
      <div style={{ display: "flex", marginTop: 26, border: `2px solid ${K.light}`, padding: 12 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", flex: 1, height: 220, border: `1px solid ${K.mat}`, background: K.panel, padding: 18, position: "relative" }}>
          <span style={{ ...serif, fontSize: size, fontStyle: "italic", lineHeight: 1, letterSpacing: -0.5 }}>{k.archetype}</span>
          <div style={{ position: "absolute", top: 16, right: 16, width: 12, height: 12, borderRadius: 6, background: K.brass }} />
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 18, borderTop: `1px solid ${K.light}`, paddingTop: 10 }}>
        <span style={{ ...serif, fontSize: 20, fontStyle: "italic" }}>{k.archetype}</span>
        <span style={{ ...sans, fontSize: 12.5, color: K.grey, marginTop: 2 }}>{k.year}. Portrait of a year, from the trades.</span>
        <span style={{ ...sans, fontSize: 15, lineHeight: 1.45, marginTop: 10 }}>{k.roast}</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "auto", paddingTop: 12, borderTop: `1px solid ${K.mat}` }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ ...serif, fontSize: 30, lineHeight: 1 }}>{k.tradesText}</span>
          <span style={{ ...sans, fontSize: 12, color: K.grey, marginTop: 4 }}>Trades</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ ...serif, fontSize: 30, lineHeight: 1 }}>{k.busiestShort}</span>
          <span style={{ ...sans, fontSize: 12, color: K.grey, marginTop: 4 }}>Busiest month</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <span style={{ ...sans, fontSize: 14, fontWeight: 600, lineHeight: "30px" }}>{k.tickers.join(" ")}</span>
          <span style={{ ...sans, fontSize: 12, color: K.grey, marginTop: 4 }}>Top three</span>
        </div>
      </div>
      <span style={{ ...sans, fontSize: 12.5, color: K.grey, marginTop: 16 }}>{c.address}</span>
    </div>
  );
}
