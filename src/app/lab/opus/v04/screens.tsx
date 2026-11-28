import type { ReactNode } from "react";
import type { LabContent } from "../_lab/content";
import "./styles.css";

/**
 * v04 Riso Overprint. Two inks on cream stock: fluorescent pink printed
 * first, blue on top, slightly out of register. Hero type and shapes are
 * printed twice; halftone dot fields fill the gaps.
 */

type C = { c: LabContent };

/** Text printed twice: a pink pass knocked out of register under a blue pass. */
function Over({ children, className = "", as: Tag = "p" }: { children: ReactNode; className?: string; as?: "p" | "h1" | "h2" | "span" }) {
  return (
    <Tag className={`v04-over ${className}`}>
      <span className="v04-pink" aria-hidden>
        {children}
      </span>
      <span className="v04-blue">{children}</span>
    </Tag>
  );
}

function Dots({ className }: { className: string }) {
  return <span className={`v04-dots ${className}`} aria-hidden />;
}

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="v04-chrome">
      <div className="v04-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <button className="v04-pause" type="button" aria-label="Pause">
        <span />
        <span />
      </button>
    </div>
  );
}

function Screen({ children, story, className = "" }: { children: ReactNode; story?: { total: number; current: number }; className?: string }) {
  return (
    <div className={`v04 v04-screen ${className}`}>
      {story && <Chrome {...story} />}
      <div className="v04-content">{children}</div>
    </div>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen className="is-landing">
      <Dots className="v04-dots-sun" />
      <span className="v04-circle" aria-hidden />
      <header className="v04-top">
        <span className="v04-tag">{c.appName}</span>
        <span className="v04-mono">Issue {c.recapYear}</span>
      </header>
      <p className="v04-mono v04-kicker">{c.landing.kicker}</p>
      <Over as="h1" className="v04-h1">
        Your 2026, as a story.
      </Over>
      <p className="v04-body">{c.landing.sentence}</p>
      <div className="v04-cta">
        <a className="v04-button" href="#connect">
          {c.landing.button} <span aria-hidden>→</span>
        </a>
        <p className="v04-note">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <Dots className="v04-dots-corner" />
      <p className="v04-mono">{t.eyebrow}</p>
      <p className="v04-sticker">{t.lead}</p>
      <Over className="v04-hero">{t.totalText}</Over>
      <Over className="v04-unit">{t.unit}</Over>
      <div className="v04-split" aria-hidden>
        <span className="is-buy" style={{ width: `${t.buyPct}%` }} />
        <span className="is-sell" />
      </div>
      <div className="v04-boxes">
        {t.stats.map((s, i) => (
          <div key={s.label} className={`v04-box v04-box-${i}`}>
            <p className="v04-box-num">{s.value}</p>
            <p className="v04-mono">{s.label}</p>
          </div>
        ))}
      </div>
      <p className="v04-mono v04-tape">{t.tape.join(" ✶ ")}</p>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }}>
      <p className="v04-mono">{y.eyebrow}</p>
      <Over as="h2" className="v04-h2">
        You traded on {y.tradingDays} days.
      </Over>
      <div className="v04-cal">
        {y.months.map((m) => (
          <div key={m.index} className={`v04-month ${m.busiest ? "is-busiest" : ""}`}>
            <p>{m.short}</p>
            <div className="v04-days">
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
      <div className="v04-callouts">
        <div className="v04-callout is-a">
          <p className="v04-mono">Busiest month</p>
          <p className="v04-callout-big">{y.busiestMonth.name}</p>
          <p className="v04-mono">{y.busiestMonth.detail}</p>
        </div>
        <div className="v04-callout is-b">
          <p className="v04-mono">Busiest day</p>
          <p className="v04-callout-big">{y.busiestDay.label}</p>
          <p className="v04-mono">{y.busiestDay.detail}</p>
        </div>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <Dots className="v04-dots-low" />
      <p className="v04-mono">{n.eyebrow}</p>
      <p className="v04-sticker">{n.lead}</p>
      <div className="v04-hero-row">
        <Over className="v04-hero v04-hero-xl">{n.countText}</Over>
        <Over className="v04-unit">{n.unit}</Over>
      </div>
      <div className="v04-chips">
        {n.tickers.map((t, i) => (
          <span key={t} className={`v04-chip v04-chip-${i}`}>
            {t}
          </span>
        ))}
      </div>
      {n.fact && <p className="v04-fact">{n.fact}</p>}
      {n.said && (
        <div className="v04-quiz">
          <p className="v04-mono">{n.quizLabel}</p>
          <p className="v04-said">{n.said}</p>
          <p className="v04-did">{n.did}</p>
          <span className="v04-stamp">{n.stamp}</span>
        </div>
      )}
    </Screen>
  );
}

export function Finale({ c }: C) {
  const f = c.finale;
  return (
    <Screen story={{ total: c.story.total, current: c.story.finale }}>
      <Dots className="v04-dots-sun v04-dots-finale" />
      <p className="v04-mono">{f.eyebrow}</p>
      <Over as="h2" className="v04-archetype">
        {f.name}
      </Over>
      <p className="v04-roast">{f.roast}</p>
      <div className="v04-boxes">
        {f.stats.map((s, i) => (
          <div key={s.label} className={`v04-box v04-box-${i}`}>
            <p className={`v04-box-num ${s.mono ? "v04-box-mono" : ""}`}>{s.value}</p>
            <p className="v04-mono">{s.label}</p>
          </div>
        ))}
      </div>
      <span className="v04-tag v04-sample">{f.sample}</span>
    </Screen>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  return (
    <div className="v04 v04-card">
      <Dots className="v04-dots-sun v04-dots-card" />
      <div className="v04-content">
        <header className="v04-top">
          <span className="v04-tag">{c.appName}</span>
          <span className="v04-mono">{k.coverageLabel ?? k.year}</span>
        </header>
        <Over as="h2" className="v04-archetype v04-archetype-card">
          {k.archetype}
        </Over>
        <p className="v04-roast v04-roast-card">{k.roast}</p>
        <div className="v04-boxes">
          <div className="v04-box v04-box-0">
            <p className="v04-box-num">{k.tradesText}</p>
            <p className="v04-mono">Trades</p>
          </div>
          <div className="v04-box v04-box-1">
            <p className="v04-box-num">{k.busiestShort}</p>
            <p className="v04-mono">Busiest</p>
          </div>
          <div className="v04-box v04-box-2">
            <p className="v04-box-num v04-box-mono">{k.tickers[0]}</p>
            <p className="v04-mono">Top ticker</p>
          </div>
        </div>
        <div className="v04-card-foot">
          <span className="v04-mono">Top 3 · {k.tickers.join(" ")}</span>
          <span className="v04-mono">{c.address}</span>
        </div>
      </div>
    </div>
  );
}
