import type { CSSProperties, ReactNode } from "react";
import { nameSize, type FinaleContent, type LabContent } from "./content";
import "./styles.css";

/**
 * r2 v03 Wall Text. No frames: the sentence is the exhibit, set large in a
 * serif on the wall, with a small placard beneath. The data is typographic
 * (tally marks, a written chronology) and a red sale dot marks the one fact
 * that matters.
 */

type C = { c: LabContent };

function Dot({ className = "" }: { className?: string }) {
  return <span className={`r2v03-dot ${className}`} aria-hidden />;
}

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="r2v03-chrome">
      <div className="r2v03-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <div className="r2v03-chrome-row">
        <span>
          {current + 1} of {total}
        </span>
        <button type="button" aria-label="Pause" className="r2v03-pause">
          <i />
          <i />
        </button>
      </div>
    </div>
  );
}

function Screen({ children, story }: { children: ReactNode; story?: { total: number; current: number } }) {
  return (
    <div className="r2v03 r2v03-screen">
      {story && <Chrome {...story} />}
      <div className={`r2v03-content ${story ? "has-chrome" : ""}`}>{children}</div>
    </div>
  );
}

/** The placard: a bold title, a line of detail, then the reading. */
function Placard({ title, detail, children }: { title: ReactNode; detail?: ReactNode; children?: ReactNode }) {
  return (
    <div className="r2v03-placard">
      <p className="r2v03-ptitle">{title}</p>
      {detail && <p className="r2v03-pdetail">{detail}</p>}
      {children}
    </div>
  );
}

/** Tally marks in groups of five: four strokes and a strike. */
function Tally({ count, filled }: { count: number; filled: number }) {
  const groups = Math.ceil(count / 5);
  return (
    <div className="r2v03-tally" aria-hidden>
      {Array.from({ length: groups }, (_, g) => {
        const n = Math.min(5, count - g * 5);
        const sells = g * 5 >= filled;
        return (
          <span key={g} className={`r2v03-group ${sells ? "is-sell" : ""}`}>
            {Array.from({ length: Math.min(4, n) }, (_, i) => (
              <i key={i} />
            ))}
            {n === 5 && <b />}
          </span>
        );
      })}
    </div>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen>
      <header className="r2v03-top">
        <span>{c.appName}</span>
        <span>{c.recapYear}</span>
      </header>
      <h1 className="r2v03-h1">
        Your {c.recapYear}, <em>as a story.</em>
      </h1>
      <Placard
        title={
          <>
            <Dot /> {c.landing.kicker}
          </>
        }
        detail={`${c.recapYear}. Your trades, read back to you.`}
      >
        <p className="r2v03-pbody">{c.landing.sentence}</p>
      </Placard>
      <div className="r2v03-cta">
        <a className="r2v03-button" href="#connect">
          {c.landing.button}
          <span aria-hidden>→</span>
        </a>
        <p className="r2v03-note">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <p className="r2v03-wall">
        {t.lead}
        <span className="r2v03-hero">
          {t.totalText}
          <Dot className="r2v03-dot-hero" />
        </span>
        <em>{t.unit}</em>
      </p>
      <Tally count={t.total} filled={t.buys} />
      <Placard title="Trade count" detail={`${c.recapYear}. One stroke per trade; buys in black, sells in grey.`}>
        <p className="r2v03-pbody">
          {t.buys} buys and {t.sells} sells, across {t.tickers} tickers.
        </p>
      </Placard>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }}>
      <p className="r2v03-wall r2v03-wall-md">
        You traded on <span className="r2v03-inline">{y.tradingDays}</span> <em>days.</em>
      </p>
      <dl className="r2v03-chrono">
        {y.months.map((m) => (
          <div key={m.index} className={m.busiest ? "is-busiest" : ""}>
            <dt>
              {m.name}
              {m.busiest && <Dot className="r2v03-dot-sm" />}
            </dt>
            <dd>
              {m.days.filter((d) => d.trades > 0).length === 0
                ? "—"
                : m.days
                    .filter((d) => d.trades > 0)
                    .map((d) => (
                      <span key={d.iso} className={d.iso === y.busiestDay.iso ? "is-top" : d.trades > 1 ? "is-multi" : ""}>
                        {d.day}
                      </span>
                    ))}
            </dd>
          </div>
        ))}
      </dl>
      <Placard title="Calendar of trade days" detail={`${c.recapYear}. The days of each month you traded; bold days had more than one trade.`}>
        <p className="r2v03-pbody">
          Busiest month: <strong>{y.busiestMonth.name}</strong>, {y.busiestMonth.detail}. Busiest day: <strong>{y.busiestDay.label}</strong>,{" "}
          {y.busiestDay.detail}.
        </p>
      </Placard>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <p className="r2v03-wall r2v03-wall-sentence">
        {n.lead}
        <span className="r2v03-hero r2v03-hero-day">
          {n.countText}
          <Dot className="r2v03-dot-hero" />
        </span>
        <em>{n.unit}</em>
      </p>
      <p className="r2v03-tickers">{n.tickers.join(", ")}</p>
      <Placard title={n.title ?? n.date} detail={`${n.date}, ${c.recapYear}.`}>
        {n.fact && <p className="r2v03-pbody">{n.fact}</p>}
        {n.said && (
          <div className="r2v03-quiz">
            <p className="r2v03-pdetail">{n.quizLabel}</p>
            <p className="r2v03-pbody">
              {n.said} <strong>{n.did}</strong>
            </p>
            <p className="r2v03-verdict">
              <Dot className="r2v03-dot-sm" /> {n.stamp}
            </p>
          </div>
        )}
      </Placard>
    </Screen>
  );
}

export function Finale({ c, f }: C & { f: FinaleContent }) {
  const size = nameSize(f.name, { max: 82, min: 50, width: 330, em: 0.44 });
  return (
    <Screen story={f.story}>
      <p className="r2v03-kicker">{f.eyebrow}</p>
      <h2 className="r2v03-name" style={{ fontSize: size }}>
        {f.name}
        <Dot className="r2v03-dot-name" />
      </h2>
      <p className="r2v03-roast">{f.roast}</p>
      <Placard title={f.name} detail={`${c.recapYear}. Portrait of a year, from the ${f.mode === "trades" ? "trades" : "holdings"}.`}>
        <div className="r2v03-stats">
          {f.stats.map((s) => (
            <p key={s.label}>
              <span className="r2v03-pdetail">{s.label}</span>
              <span className="r2v03-stat">{s.value}</span>
            </p>
          ))}
        </div>
        <p className="r2v03-pdetail r2v03-sample">{f.sample}</p>
      </Placard>
    </Screen>
  );
}

/* --- Share card: inline styles, flex only, solid fills and borders, so the image renderer can draw it. --- */

const K = { wall: "#F7F6F2", ink: "#1A1918", grey: "#625F59", red: "#D7301F" };
const serif: CSSProperties = { fontFamily: "var(--r2v03-display), Georgia, serif" };
const sans: CSSProperties = { fontFamily: "var(--r2v03-text), Arial, sans-serif" };

export function ShareCard({ c }: C) {
  const k = c.card;
  const size = nameSize(k.archetype, { max: 70, min: 44, width: 330, em: 0.44 });
  return (
    <div style={{ width: 390, height: 693, background: K.wall, color: K.ink, display: "flex", flexDirection: "column", padding: "28px 28px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ ...sans, fontSize: 13, fontWeight: 600 }}>{c.appName}</span>
        <span style={{ ...sans, fontSize: 13, color: K.grey }}>{k.coverageLabel ?? k.year}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", marginTop: 50 }}>
        <div style={{ width: 11, height: 11, borderRadius: 6, background: K.red, marginRight: 8 }} />
        <span style={{ ...sans, fontSize: 13, color: K.grey }}>My {k.year} archetype</span>
      </div>
      <span style={{ ...serif, fontSize: size, fontWeight: 300, lineHeight: 0.98, letterSpacing: -1, marginTop: 12 }}>{k.archetype}</span>
      <span style={{ ...serif, fontSize: 21, lineHeight: 1.35, marginTop: 22 }}>{k.roast}</span>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", width: 230, borderTop: `1px solid ${K.ink}`, paddingTop: 10 }}>
        <span style={{ ...sans, fontSize: 13, fontWeight: 700 }}>{k.archetype}</span>
        <span style={{ ...sans, fontSize: 12.5, color: K.grey, marginTop: 2 }}>{k.year}. Portrait of a year, from the trades.</span>
        <span style={{ ...sans, fontSize: 13, lineHeight: 1.5, marginTop: 8 }}>
          {k.tradesText} trades. Busiest in {k.busiestMonth}. Most traded: {k.tickers.join(", ")}.
        </span>
      </div>
      <span style={{ ...sans, fontSize: 12.5, color: K.grey, marginTop: 18 }}>{c.address}</span>
    </div>
  );
}
