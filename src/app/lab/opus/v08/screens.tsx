import type { ReactNode } from "react";
import type { LabContent } from "../_lab/content";
import "./styles.css";

/**
 * v08 Late Edition. Every screen is the front page of a broadsheet about
 * your year: masthead, dateline, column rules, a red section flag, and the
 * quiz receipt printed as a correction.
 */

type C = { c: LabContent };

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="v08-chrome">
      <div className="v08-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <button className="v08-pause" type="button" aria-label="Pause">
        <span />
        <span />
      </button>
    </div>
  );
}

function Masthead({ c, no, flag, small }: { c: LabContent; no: string; flag?: string; small?: boolean }) {
  return (
    <header className={`v08-mast ${small ? "is-small" : ""}`}>
      <p className="v08-mast-name">{c.appName}</p>
      <p className="v08-dateline">
        <span>Vol. {c.recapYear}</span>
        <span>{no}</span>
        <span>{c.period}</span>
      </p>
      {flag && <span className="v08-flag">{flag}</span>}
    </header>
  );
}

function Screen({ children, story }: { children: ReactNode; story?: { total: number; current: number } }) {
  return (
    <div className="v08 v08-screen">
      {story && <Chrome {...story} />}
      <div className={`v08-content ${story ? "has-chrome" : ""}`}>{children}</div>
    </div>
  );
}

const no = (i: number) => `No. ${String(i + 1).padStart(2, "0")}`;

export function Landing({ c }: C) {
  return (
    <Screen>
      <Masthead c={c} no="Morning edition" />
      <p className="v08-kicker">{c.landing.kicker}</p>
      <h1 className="v08-h1">{c.landing.headline}</h1>
      <p className="v08-lede">{c.landing.sentence}</p>
      <div className="v08-cols">
        <div>
          <p className="v08-colhead">Inside</p>
          <ul className="v08-index">
            <li>
              Your busiest month
            </li>
            <li>
              The ticker you couldn&apos;t quit
            </li>
            <li>
              What you did on Nov 5
            </li>
          </ul>
        </div>
        <div>
          <p className="v08-colhead">Also today</p>
          <p className="v08-small">
            <b>{c.landing.demo}.</b> Made-up data. Yours is built from your real trades.
          </p>
        </div>
      </div>
      <div className="v08-cta">
        <a className="v08-button" href="#connect">
          {c.landing.button}
        </a>
        <p className="v08-small v08-center">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <Masthead c={c} no={no(c.story.tradeCount)} flag="Trades" small />
      <p className="v08-kicker">{t.eyebrow}</p>
      <p className="v08-lead">{t.lead}</p>
      <p className="v08-hero">{t.totalText}</p>
      <p className="v08-unit">{t.unit}</p>
      <div className="v08-table">
        {t.stats.map((s) => (
          <div key={s.label}>
            <p className="v08-colhead">{s.label}</p>
            <p className="v08-num">{s.value}</p>
          </div>
        ))}
      </div>
      <p className="v08-small v08-split-note">
        Buys made up {t.buyPct}% of the year&apos;s trades; sells the other {100 - t.buyPct}%.
      </p>
      <div className="v08-agate">
        <p className="v08-colhead">Most active</p>
        <p>
          {t.tape.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </p>
      </div>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }}>
      <Masthead c={c} no={no(c.story.yearPicture)} flag="Almanac" small />
      <p className="v08-kicker">{y.eyebrow}</p>
      <h2 className="v08-h2">{y.headline}</h2>
      <div className="v08-cal">
        {y.months.map((m) => (
          <div key={m.index} className={`v08-month ${m.busiest ? "is-busiest" : ""}`}>
            <p>{m.short}</p>
            <div className="v08-days">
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
      <div className="v08-cols v08-cols-end">
        <div>
          <p className="v08-colhead">Busiest month</p>
          <p className="v08-pull">{y.busiestMonth.name}</p>
          <p className="v08-small">{y.busiestMonth.detail}</p>
        </div>
        <div>
          <p className="v08-colhead">Busiest day</p>
          <p className="v08-pull is-red">{y.busiestDay.label}</p>
          <p className="v08-small">{y.busiestDay.detail}</p>
        </div>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <Masthead c={c} no={no(c.story.nov5)} flag="Extra" small />
      <p className="v08-kicker">{n.eyebrow}</p>
      <h2 className="v08-h2 v08-h2-big">{n.lead}</h2>
      <p className="v08-day-row">
        <span className="v08-inline-num">{n.countText}</span>
        <em>{n.unit}</em>
      </p>
      {n.fact && <p className="v08-dek">{n.fact}</p>}
      <div className="v08-agate v08-agate-day">
        <p className="v08-colhead">Your trades that day</p>
        <p>
          {n.tickers.map((x) => (
            <span key={x}>
              {x} <small>{n.action === "bought" ? "buy" : n.action === "sold" ? "sell" : "trade"}</small>
            </span>
          ))}
        </p>
      </div>
      {n.said && (
        <div className="v08-correction">
          <p className="v08-colhead">
            Correction <span>· {n.quizLabel}</span>
          </p>
          <p className="v08-said">{n.said}</p>
          <p className="v08-did">{n.did}</p>
          <span className="v08-stamp">{n.stamp}</span>
        </div>
      )}
    </Screen>
  );
}

export function Finale({ c }: C) {
  const f = c.finale;
  return (
    <Screen story={{ total: c.story.total, current: c.story.finale }}>
      <Masthead c={c} no={no(c.story.finale)} flag="Verdict" small />
      <p className="v08-kicker">{f.eyebrow}</p>
      <h2 className="v08-archetype">{f.name}</h2>
      <blockquote className="v08-quote">{f.roast}</blockquote>
      <div className="v08-table v08-table-end">
        {f.stats.map((s) => (
          <div key={s.label}>
            <p className="v08-colhead">{s.label}</p>
            <p className={`v08-num ${s.mono ? "is-ticker" : ""}`}>{s.value}</p>
          </div>
        ))}
      </div>
      <p className="v08-small v08-center v08-sample">{f.sample}</p>
    </Screen>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  return (
    <div className="v08 v08-card">
      <div className="v08-content">
        <Masthead c={c} no={k.coverageLabel ?? "Final edition"} flag="Verdict" />
        <h2 className="v08-archetype v08-archetype-card">{k.archetype}</h2>
        <blockquote className="v08-quote v08-quote-card">{k.roast}</blockquote>
        <div className="v08-table v08-table-end">
          <div>
            <p className="v08-colhead">Trades</p>
            <p className="v08-num">{k.tradesText}</p>
          </div>
          <div>
            <p className="v08-colhead">Busiest</p>
            <p className="v08-num">{k.busiestShort}</p>
          </div>
          <div>
            <p className="v08-colhead">Top tickers</p>
            <p className="v08-tickers">{k.tickers.join(" ")}</p>
          </div>
        </div>
        <p className="v08-small v08-center v08-address">{c.address}</p>
      </div>
    </div>
  );
}
