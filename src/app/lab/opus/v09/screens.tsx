import type { ReactNode } from "react";
import type { LabContent } from "../_lab/content";
import { contourPaths, monthHills } from "./contours";
import "./styles.css";

/**
 * v09 Contour Field. Every screen sits on a topographic map whose terrain
 * is the person's year: one hill per month, as high as that month's trades.
 * The busiest month is the summit.
 */

type C = { c: LabContent };

const LEVELS = [0.08, 0.16, 0.24, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8, 0.88, 0.96];

function Terrain({ c, w, h, className = "" }: C & { w: number; h: number; className?: string }) {
  const hills = monthHills(c.card.monthly, w, h);
  const paths = contourPaths(hills, w, h, LEVELS, 7);
  const top = hills[c.year.busiestMonth.index];
  return (
    <svg className={`v09-terrain ${className}`} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      {paths.map((d, i) => (
        <path key={i} d={d} className={i % 4 === 3 ? "is-index" : ""} />
      ))}
      <g className="v09-summit" transform={`translate(${top.x} ${top.y})`}>
        <path d="M0 -7 L6 4 L-6 4 Z" />
      </g>
    </svg>
  );
}

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="v09-chrome">
      <div className="v09-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <button className="v09-pause" type="button" aria-label="Pause">
        <span />
        <span />
      </button>
    </div>
  );
}

function Screen({ c, children, story, dim }: C & { children: ReactNode; story?: { total: number; current: number }; dim?: boolean }) {
  return (
    <div className="v09 v09-screen">
      <Terrain c={c} w={390} h={844} className={dim ? "is-dim" : ""} />
      {story && <Chrome {...story} />}
      <div className={`v09-content ${story ? "has-chrome" : ""}`}>{children}</div>
    </div>
  );
}

/** Profile: the year's monthly trades as a terrain cross-section. */
function Profile({ c }: C) {
  const v = c.card.monthly;
  const max = Math.max(1, ...v);
  const w = 346;
  const h = 70;
  const pts = v.map((x, i) => [(i / (v.length - 1)) * w, h - (x / max) * (h - 8)]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
  const top = c.year.busiestMonth.index;
  return (
    <figure className="v09-profile">
      <svg viewBox={`0 0 ${w} ${h + 2}`} aria-hidden>
        <path d={`${line}L${w} ${h}L0 ${h}Z`} className="v09-profile-fill" />
        <path d={line} className="v09-profile-line" />
        <circle cx={pts[top][0]} cy={pts[top][1]} r={4} className="v09-profile-top" />
      </svg>
      <figcaption>
        <span>Jan</span>
        <span>Profile · trades per month</span>
        <span>Dec</span>
      </figcaption>
    </figure>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen c={c}>
      <header className="v09-top">
        <span className="v09-brand">{c.appName}</span>
        <span className="v09-label">{c.recapYear}</span>
      </header>
      <p className="v09-label v09-kicker">{c.landing.kicker}</p>
      <h1 className="v09-h1">{c.landing.headline}</h1>
      <p className="v09-body">{c.landing.sentence}</p>
      <div className="v09-cta">
        <a className="v09-button" href="#connect">
          {c.landing.button}
          <span aria-hidden>↗</span>
        </a>
        <p className="v09-note">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen c={c} story={{ total: c.story.total, current: c.story.tradeCount }} dim>
      <p className="v09-label">{t.eyebrow}</p>
      <p className="v09-lead">{t.lead}</p>
      <p className="v09-hero">{t.totalText}</p>
      <p className="v09-unit">{t.unit}</p>
      <div className="v09-readings">
        {t.stats.map((s) => (
          <div key={s.label}>
            <p className="v09-label">{s.label}</p>
            <p className="v09-num">{s.value}</p>
          </div>
        ))}
      </div>
      <Profile c={c} />
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen c={c} story={{ total: c.story.total, current: c.story.yearPicture }} dim>
      <p className="v09-label">{y.eyebrow}</p>
      <h2 className="v09-h2">
        You traded on <em>{y.tradingDays}</em> days.
      </h2>
      <div className="v09-cal">
        {y.months.map((m) => (
          <div key={m.index} className={`v09-month ${m.busiest ? "is-busiest" : ""}`}>
            <p>
              {m.short}
              {m.busiest && <span aria-hidden> ▲</span>}
            </p>
            <div className="v09-days">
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
      <div className="v09-pair">
        <div>
          <p className="v09-label">▲ Busiest month · summit</p>
          <p className="v09-pair-big">{y.busiestMonth.name}</p>
          <p className="v09-note">{y.busiestMonth.detail}</p>
        </div>
        <div>
          <p className="v09-label">◉ Busiest day</p>
          <p className="v09-pair-big is-orange">{y.busiestDay.label}</p>
          <p className="v09-note">{y.busiestDay.detail}</p>
        </div>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen c={c} story={{ total: c.story.total, current: c.story.nov5 }} dim>
      <p className="v09-label">{n.eyebrow}</p>
      <p className="v09-lead">{n.lead}</p>
      <div className="v09-hero-row">
        <p className="v09-hero v09-hero-xl">{n.countText}</p>
        <p className="v09-unit">{n.unit}</p>
      </div>
      <ul className="v09-points">
        {n.tickers.map((t) => (
          <li key={t}>
            <span aria-hidden>◉</span> {t}
          </li>
        ))}
      </ul>
      {n.fact && <p className="v09-note v09-fact">{n.fact}</p>}
      {n.said && (
        <div className="v09-quiz">
          <div className="v09-quiz-head">
            <p className="v09-label">{n.quizLabel}</p>
            <span className="v09-stamp">{n.stamp}</span>
          </div>
          <p className="v09-said">{n.said}</p>
          <p className="v09-did">{n.did}</p>
        </div>
      )}
    </Screen>
  );
}

export function Finale({ c }: C) {
  const f = c.finale;
  return (
    <Screen c={c} story={{ total: c.story.total, current: c.story.finale }}>
      <p className="v09-label">{f.eyebrow}</p>
      <h2 className="v09-archetype">{f.name}</h2>
      <p className="v09-roast">{f.roast}</p>
      <div className="v09-readings v09-readings-end">
        {f.stats.map((s) => (
          <div key={s.label}>
            <p className="v09-label">{s.label}</p>
            <p className="v09-num">{s.value}</p>
          </div>
        ))}
      </div>
      <p className="v09-label v09-sample">{f.sample}</p>
    </Screen>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  return (
    <div className="v09 v09-card">
      <Terrain c={c} w={390} h={693} />
      <div className="v09-content">
        <header className="v09-top">
          <span className="v09-brand">{c.appName}</span>
          <span className="v09-label">{k.coverageLabel ?? k.year}</span>
        </header>
        <h2 className="v09-archetype v09-archetype-card">{k.archetype}</h2>
        <p className="v09-roast v09-roast-card">{k.roast}</p>
        <div className="v09-readings v09-readings-end">
          <div>
            <p className="v09-label">Trades</p>
            <p className="v09-num">{k.tradesText}</p>
          </div>
          <div>
            <p className="v09-label">▲ Busiest</p>
            <p className="v09-num">{k.busiestShort}</p>
          </div>
          <div>
            <p className="v09-label">Top 3</p>
            <p className="v09-num v09-num-sm">{k.tickers.join(" ")}</p>
          </div>
        </div>
        <p className="v09-label v09-address">{c.address}</p>
      </div>
    </div>
  );
}
