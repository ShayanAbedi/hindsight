import type { ReactNode } from "react";
import type { LabContent } from "./content";
import "./styles.css";

/**
 * v10 Velvet Deco. A members'-club statement: burgundy velvet, gold foil,
 * Art Deco sunbursts rising behind every hero element, and stepped
 * double-line frames.
 */

type C = { c: LabContent };

/** A half sunburst fan: alternating gold rays from a point on the baseline. */
function Sunburst({ rays = 28, className = "" }: { rays?: number; className?: string }) {
  const r = 200;
  const wedges = [];
  for (let i = 0; i < rays; i += 2) {
    const a0 = Math.PI + (i / rays) * Math.PI;
    const a1 = Math.PI + ((i + 1) / rays) * Math.PI;
    wedges.push(
      <path
        key={i}
        d={`M${r} ${r} L${(r + r * Math.cos(a0)).toFixed(1)} ${(r + r * Math.sin(a0)).toFixed(1)} L${(r + r * Math.cos(a1)).toFixed(1)} ${(r + r * Math.sin(a1)).toFixed(1)} Z`}
      />,
    );
  }
  return (
    <svg className={`v10-sun ${className}`} viewBox={`0 0 ${r * 2} ${r}`} aria-hidden>
      {wedges}
      <circle cx={r} cy={r} r={r * 0.36} className="v10-sun-disc" />
      <circle cx={r} cy={r} r={r * 0.42} className="v10-sun-ring" />
      <circle cx={r} cy={r} r={r * 0.99} className="v10-sun-ring" />
    </svg>
  );
}

function Frame() {
  return (
    <div className="v10-frame" aria-hidden>
      <span className="v10-corner is-tl" />
      <span className="v10-corner is-tr" />
      <span className="v10-corner is-bl" />
      <span className="v10-corner is-br" />
    </div>
  );
}

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="v10-chrome">
      <div className="v10-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <button className="v10-pause" type="button" aria-label="Pause">
        <span />
        <span />
      </button>
    </div>
  );
}

function Screen({ children, story }: { children: ReactNode; story?: { total: number; current: number } }) {
  return (
    <div className="v10 v10-screen">
      <Frame />
      {story && <Chrome {...story} />}
      <div className={`v10-content ${story ? "has-chrome" : ""}`}>{children}</div>
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <p className="v10-label">
      <span aria-hidden>◆</span> {children} <span aria-hidden>◆</span>
    </p>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen>
      <p className="v10-brand">{c.appName}</p>
      <p className="v10-sub">Est. {c.recapYear}</p>
      <div className="v10-stage v10-stage-landing">
        <Sunburst />
      </div>
      <Label>{c.landing.kicker}</Label>
      <h1 className="v10-h1">{c.landing.headline}</h1>
      <p className="v10-body">{c.landing.sentence}</p>
      <div className="v10-cta">
        <a className="v10-button" href="#connect">
          {c.landing.button}
        </a>
        <p className="v10-note">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <Label>{t.eyebrow}</Label>
      <p className="v10-lead">{t.lead}</p>
      <div className="v10-stage">
        <Sunburst />
        <p className="v10-hero">{t.totalText}</p>
      </div>
      <p className="v10-unit">{t.unit}</p>
      <div className="v10-split" aria-hidden>
        <span style={{ width: `${t.buyPct}%` }} />
        <span />
      </div>
      <p className="v10-note v10-split-key">
        {t.buyPct}% buys <span aria-hidden>◆</span> {100 - t.buyPct}% sells
      </p>
      <div className="v10-stats v10-stats-end">
        {t.stats.map((s) => (
          <div key={s.label}>
            <p className="v10-num">{s.value}</p>
            <p className="v10-label v10-label-sm">{s.label}</p>
          </div>
        ))}
      </div>
      <p className="v10-note v10-center v10-tape">{t.tape.join("  ◆  ")}</p>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }}>
      <Label>{y.eyebrow}</Label>
      <h2 className="v10-h2">
        You traded on <em>{y.tradingDays}</em> days.
      </h2>
      <div className="v10-cal">
        {y.months.map((m) => (
          <div key={m.index} className={`v10-month ${m.busiest ? "is-busiest" : ""}`}>
            <p>{m.short}</p>
            <div className="v10-days">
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
      <div className="v10-stats v10-stats-2">
        <div>
          <p className="v10-label v10-label-sm">Busiest month</p>
          <p className="v10-num v10-num-md">{y.busiestMonth.name}</p>
          <p className="v10-note">{y.busiestMonth.detail}</p>
        </div>
        <div>
          <p className="v10-label v10-label-sm">Busiest day</p>
          <p className="v10-num v10-num-md is-rose">{y.busiestDay.label}</p>
          <p className="v10-note">{y.busiestDay.detail}</p>
        </div>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <Label>{n.eyebrow}</Label>
      <p className="v10-lead">{n.lead}</p>
      <div className="v10-stage">
        <Sunburst rays={20} />
        <p className="v10-hero v10-hero-xl">{n.countText}</p>
      </div>
      <p className="v10-unit">{n.unit}</p>
      <p className="v10-tickers">{n.tickers.join("  ◆  ")}</p>
      {n.fact && <p className="v10-note v10-center v10-fact">{n.fact}</p>}
      {n.said && (
        <div className="v10-quiz">
          <span className="v10-seal">{n.stamp}</span>
          <p className="v10-label v10-label-sm">{n.quizLabel}</p>
          <p className="v10-said">{n.said}</p>
          <p className="v10-did">{n.did}</p>
        </div>
      )}
    </Screen>
  );
}

export function Finale({ c }: C) {
  const f = c.finale;
  return (
    <Screen story={{ total: c.story.total, current: c.story.finale }}>
      <Label>{f.eyebrow}</Label>
      <div className="v10-stage v10-stage-finale">
        <Sunburst rays={36} />
      </div>
      <h2 className="v10-archetype">{f.name}</h2>
      <p className="v10-roast">{f.roast}</p>
      <div className="v10-stats v10-stats-end">
        {f.stats.map((s) => (
          <div key={s.label}>
            <p className="v10-num">{s.value}</p>
            <p className="v10-label v10-label-sm">{s.label}</p>
          </div>
        ))}
      </div>
      <p className="v10-label v10-label-sm v10-sample">{f.sample}</p>
    </Screen>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  return (
    <div className="v10 v10-card">
      <Frame />
      <div className="v10-content">
        <p className="v10-brand">{c.appName}</p>
        <p className="v10-sub">{k.coverageLabel ?? `Est. ${k.year}`}</p>
        <div className="v10-stage v10-stage-card">
          <Sunburst rays={36} />
        </div>
        <h2 className="v10-archetype v10-archetype-card">{k.archetype}</h2>
        <p className="v10-roast v10-roast-card">{k.roast}</p>
        <div className="v10-stats v10-stats-end">
          <div>
            <p className="v10-num">{k.tradesText}</p>
            <p className="v10-label v10-label-sm">Trades</p>
          </div>
          <div>
            <p className="v10-num">{k.busiestShort}</p>
            <p className="v10-label v10-label-sm">Busiest</p>
          </div>
          <div>
            <p className="v10-num v10-num-sm">{k.tickers.join(" ")}</p>
            <p className="v10-label v10-label-sm">Top tickers</p>
          </div>
        </div>
        <p className="v10-label v10-label-sm v10-address">{c.address}</p>
      </div>
    </div>
  );
}
