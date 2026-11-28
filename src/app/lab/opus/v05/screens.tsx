import type { ReactNode } from "react";
import type { LabContent } from "../_lab/content";
import "./styles.css";

/**
 * v05 Tomato Press. A poster on every screen: tomato ground, condensed type,
 * one numeral so big the screen edge crops it, and a mustard stamp.
 */

type C = { c: LabContent };

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="v05-chrome">
      <div className="v05-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <button className="v05-pause" type="button" aria-label="Pause">
        <span />
        <span />
      </button>
    </div>
  );
}

function Screen({ children, story, className = "" }: { children: ReactNode; story?: { total: number; current: number }; className?: string }) {
  return (
    <div className={`v05 v05-screen ${className}`}>
      {story && <Chrome {...story} />}
      {children}
    </div>
  );
}

function Stamp({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`v05-stamp ${className}`}>{children}</span>;
}

export function Landing({ c }: C) {
  return (
    <Screen className="is-landing">
      <p className="v05-ghost" aria-hidden>
        {c.recapYear}
      </p>
      <div className="v05-pad">
        <header className="v05-top">
          <span className="v05-brand">{c.appName}</span>
          <span className="v05-small">{c.recapYear}</span>
        </header>
        <p className="v05-small v05-kicker">{c.landing.kicker}</p>
        <h1 className="v05-h1">
          Your
          <br />
          2026,
          <br />
          as a story.
        </h1>
        <Stamp className="v05-stamp-landing">One-minute recap</Stamp>
        <p className="v05-body">{c.landing.sentence}</p>
        <div className="v05-cta">
          <a className="v05-button" href="#connect">
            {c.landing.button} <span aria-hidden>→</span>
          </a>
          <p className="v05-note">{c.landing.readOnly}</p>
        </div>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <div className="v05-pad">
        <p className="v05-small">{t.eyebrow}</p>
        <p className="v05-lead">{t.lead}</p>
      </div>
      <p className="v05-giant v05-giant-trades">{t.totalText}</p>
      <Stamp className="v05-stamp-unit">{t.unit}</Stamp>
      <div className="v05-band">
        {t.stats.map((s) => (
          <div key={s.label}>
            <p className="v05-band-num">{s.value}</p>
            <p className="v05-band-label">{s.label}</p>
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
      <div className="v05-pad">
        <p className="v05-small">{y.eyebrow}</p>
        <h2 className="v05-h2">
          You traded on <span>{y.tradingDays}</span> days.
        </h2>
        <div className="v05-cal">
          {y.months.map((m) => (
            <div key={m.index} className={`v05-month ${m.busiest ? "is-busiest" : ""}`}>
              <p>{m.short}</p>
              <div className="v05-days">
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
      </div>
      <div className="v05-band v05-band-2">
        <div>
          <p className="v05-band-label">Busiest month</p>
          <p className="v05-band-num">{y.busiestMonth.name}</p>
          <p className="v05-band-label">{y.busiestMonth.detail}</p>
        </div>
        <div>
          <p className="v05-band-label">Busiest day</p>
          <p className="v05-band-num">{y.busiestDay.label}</p>
          <p className="v05-band-label">{y.busiestDay.detail}</p>
        </div>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <div className="v05-pad">
        <p className="v05-small">{n.eyebrow}</p>
        <p className="v05-lead">{n.lead}</p>
      </div>
      <p className="v05-giant v05-giant-day">{n.countText}</p>
      <Stamp className="v05-stamp-day">{n.unit}</Stamp>
      <ul className="v05-tickers">
        {n.tickers.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <div className="v05-bottom">
        {n.fact && <p className="v05-note v05-fact">{n.fact}</p>}
        {n.said && (
          <div className="v05-quiz">
            <p className="v05-band-label">{n.quizLabel}</p>
            <p className="v05-said">{n.said}</p>
            <p className="v05-did">{n.did}</p>
            <Stamp className="v05-stamp-quiz">{n.stamp}</Stamp>
          </div>
        )}
      </div>
    </Screen>
  );
}

export function Finale({ c }: C) {
  const f = c.finale;
  return (
    <Screen story={{ total: c.story.total, current: c.story.finale }}>
      <div className="v05-pad">
        <p className="v05-small">{f.eyebrow}</p>
        <h2 className="v05-archetype">
          {f.words.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </h2>
        <p className="v05-roast">{f.roast}</p>
        <Stamp className="v05-stamp-sample">{f.sample}</Stamp>
      </div>
      <div className="v05-band">
        {f.stats.map((s) => (
          <div key={s.label}>
            <p className="v05-band-num">{s.value}</p>
            <p className="v05-band-label">{s.label}</p>
          </div>
        ))}
      </div>
    </Screen>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  return (
    <div className="v05 v05-card">
      <p className="v05-ghost v05-ghost-card" aria-hidden>
        {k.tradesText}
      </p>
      <div className="v05-pad">
        <header className="v05-top">
          <span className="v05-brand">{c.appName}</span>
          <span className="v05-small">{k.coverageLabel ?? k.year}</span>
        </header>
        <h2 className="v05-archetype v05-archetype-card">
          {k.archetype.split(" ").map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </h2>
        <p className="v05-roast v05-roast-card">{k.roast}</p>
      </div>
      <div className="v05-band v05-band-card">
        <div>
          <p className="v05-band-num">{k.tradesText}</p>
          <p className="v05-band-label">Trades</p>
        </div>
        <div>
          <p className="v05-band-num">{k.busiestShort}</p>
          <p className="v05-band-label">Busiest month</p>
        </div>
        <div className="v05-span3">
          <p className="v05-band-label">Top tickers</p>
          <p className="v05-band-num v05-band-tickers">{k.tickers.join(" · ")}</p>
        </div>
        <p className="v05-band-label v05-span3 v05-address">{c.address}</p>
      </div>
    </div>
  );
}
