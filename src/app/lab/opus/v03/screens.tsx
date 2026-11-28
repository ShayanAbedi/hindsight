import type { ReactNode } from "react";
import type { CalendarMonth, LabContent } from "./content";
import "./styles.css";

/**
 * v03 Moonwatch. A night sky, one calm serif, and a moon whose phase is
 * always data: monthly moons wax with trades, buys and sells are phases,
 * the busiest month is the full moon.
 */

type C = { c: LabContent };

/** Lit part of a waxing moon, lit fraction `f` from 0 to 1, as an SVG path. */
function litPath(f: number, r: number, cx: number, cy: number): string {
  const p = Math.max(0, Math.min(1, f));
  if (p >= 0.999) return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  const rx = r * Math.abs(1 - 2 * p);
  const sweep = p > 0.5 ? 1 : 0;
  return `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${sweep} ${cx} ${cy - r} Z`;
}

function Moon({ f, size, glow, className = "" }: { f: number; size: number; glow?: boolean; className?: string }) {
  const r = size / 2 - 1;
  const c = size / 2;
  return (
    <svg className={`v03-moon ${glow ? "is-glow" : ""} ${className}`} width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={c} cy={c} r={r} className="v03-moon-dark" />
      {f > 0.001 && <path d={litPath(f, r, c, c)} className="v03-moon-lit" />}
    </svg>
  );
}

/** Deterministic star positions from a seed (a small LCG). */
function starField(n: number, seed: number, w: number, h: number) {
  let a = seed;
  const rand = () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
  return Array.from({ length: n }, () => ({ x: rand() * w, y: rand() * h, r: rand() < 0.12 ? 1.3 : 0.7, o: 0.25 + rand() * 0.5 }));
}

function Stars({ n, seed, w, h }: { n: number; seed: number; w: number; h: number }) {
  return (
    <svg className="v03-stars" viewBox={`0 0 ${w} ${h}`} aria-hidden>
      {starField(n, seed, w, h).map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.o} />
      ))}
    </svg>
  );
}

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="v03-chrome">
      <div className="v03-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <button className="v03-pause" type="button" aria-label="Pause">
        <span />
        <span />
      </button>
    </div>
  );
}

function Screen({ children, story, seed = 7 }: { children: ReactNode; story?: { total: number; current: number }; seed?: number }) {
  return (
    <div className="v03 v03-screen">
      <Stars n={70} seed={seed} w={390} h={844} />
      {story && <Chrome {...story} />}
      <div className="v03-content">{children}</div>
    </div>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen seed={3}>
      <header className="v03-top">
        <span className="v03-label">{c.appName}</span>
        <span className="v03-label">{c.recapYear}</span>
      </header>
      <Moon f={0.38} size={150} className="v03-landing-moon" />
      <p className="v03-label v03-center">{c.landing.kicker}</p>
      <h1 className="v03-h1">
        Your 2026, <em>as a story.</em>
      </h1>
      <p className="v03-body v03-center">{c.landing.sentence}</p>
      <div className="v03-cta">
        <a className="v03-button" href="#connect">
          {c.landing.button}
        </a>
        <p className="v03-note">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  const parts = [
    { ...t.stats[0], f: t.buys / t.total },
    { ...t.stats[1], f: t.sells / t.total },
  ];
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }} seed={11}>
      <p className="v03-label v03-center v03-eyebrow">{t.eyebrow}</p>
      <div className="v03-stage">
        <p className="v03-lead">{t.lead}</p>
        <p className="v03-hero">{t.totalText}</p>
        <p className="v03-unit">{t.unit}</p>
      </div>
      <div className="v03-phases">
        {parts.map((p) => (
          <div key={p.label}>
            <Moon f={p.f} size={64} />
            <p className="v03-num">{p.value}</p>
            <p className="v03-label">{p.label}</p>
          </div>
        ))}
        <div>
          <span className="v03-star" aria-hidden>
            ✦
          </span>
          <p className="v03-num">{t.stats[2].value}</p>
          <p className="v03-label">{t.stats[2].label}</p>
        </div>
      </div>
      <p className="v03-note v03-center v03-foot">
        The lit part of each moon is its share of your {t.totalText} trades.
      </p>
    </Screen>
  );
}

/** A month: its moon lit by trade volume, ringed by one dot per day. */
function Orbit({ m, max, topDay }: { m: CalendarMonth; max: number; topDay: string }) {
  const size = 78;
  const c = size / 2;
  const R = 34;
  return (
    <div className={`v03-orbit ${m.busiest ? "is-busiest" : ""}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        {m.days.map((d, i) => {
          const a = (i / m.days.length) * Math.PI * 2 - Math.PI / 2;
          const cls = d.iso === topDay ? "is-top" : d.trades > 0 ? "is-trade" : d.covered ? "" : "is-out";
          return <circle key={d.iso} cx={c + R * Math.cos(a)} cy={c + R * Math.sin(a)} r={d.trades > 0 ? 2.3 : 1.1} className={`v03-day ${cls}`} />;
        })}
        <circle cx={c} cy={c} r={21} className="v03-moon-dark" />
        {m.trades > 0 && <path d={litPath(m.trades / max, 21, c, c)} className="v03-moon-lit" />}
      </svg>
      <p className="v03-orbit-name">{m.short}</p>
      <p className="v03-orbit-count">{m.trades || "—"}</p>
    </div>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }} seed={19}>
      <p className="v03-label v03-center v03-eyebrow">{y.eyebrow}</p>
      <h2 className="v03-h2">
        You traded on <em>{y.tradingDays}</em> days.
      </h2>
      <div className="v03-orbits">
        {y.months.map((m) => (
          <Orbit key={m.index} m={m} max={y.maxMonth} topDay={y.busiestDay.iso} />
        ))}
      </div>
      <p className="v03-note v03-center">Each dot is a day. Lit dots are days you traded; each moon waxes with that month&apos;s trades.</p>
      <div className="v03-pair">
        <div>
          <p className="v03-label">Busiest month</p>
          <p className="v03-pair-value">{y.busiestMonth.name}</p>
          <p className="v03-note">{y.busiestMonth.detail}, the full moon</p>
        </div>
        <div>
          <p className="v03-label">Busiest day</p>
          <p className="v03-pair-value">{y.busiestDay.label}</p>
          <p className="v03-note">{y.busiestDay.detail}</p>
        </div>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }} seed={23}>
      <p className="v03-label v03-center v03-eyebrow">{n.eyebrow}</p>
      <div className="v03-stage">
        <Moon f={0} size={56} className="v03-new-moon" />
        <p className="v03-lead">{n.lead}</p>
        <p className="v03-hero">{n.countText}</p>
        <p className="v03-unit">{n.unit}</p>
        <p className="v03-tickers">{n.tickers.join("  ·  ")}</p>
      </div>
      {n.fact && <p className="v03-note v03-center v03-fact">{n.fact}</p>}
      {n.said && (
        <div className="v03-quiz">
          <p className="v03-label">{n.quizLabel}</p>
          <p className="v03-said">{n.said}</p>
          <p className="v03-did">{n.did}</p>
          <p className={`v03-verdict ${n.matches ? "is-match" : ""}`}>{n.stamp}</p>
        </div>
      )}
    </Screen>
  );
}

export function Finale({ c }: C) {
  const f = c.finale;
  return (
    <Screen story={{ total: c.story.total, current: c.story.finale }} seed={31}>
      <p className="v03-label v03-center v03-eyebrow">{f.eyebrow}</p>
      <Moon f={1} size={120} glow className="v03-full" />
      <h2 className="v03-archetype">{f.name}</h2>
      <p className="v03-roast">{f.roast}</p>
      <div className="v03-stats">
        {f.stats.map((s) => (
          <div key={s.label}>
            <p className={`v03-num ${s.mono ? "v03-mono" : ""}`}>{s.value}</p>
            <p className="v03-label">{s.label}</p>
          </div>
        ))}
      </div>
      <p className="v03-label v03-center v03-sample">{f.sample}</p>
    </Screen>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  return (
    <div className="v03 v03-card">
      <Stars n={60} seed={41} w={390} h={693} />
      <div className="v03-content">
        <header className="v03-top">
          <span className="v03-label">{c.appName}</span>
          <span className="v03-label">{k.coverageLabel ?? k.year}</span>
        </header>
        <Moon f={1} size={92} glow className="v03-full v03-full-card" />
        <h2 className="v03-archetype v03-archetype-card">{k.archetype}</h2>
        <p className="v03-roast v03-roast-card">{k.roast}</p>
        <p className="v03-card-tickers">{k.tickers.join("  ·  ")}</p>
        <div className="v03-stats v03-stats-2">
          <div>
            <p className="v03-num">{k.tradesText}</p>
            <p className="v03-label">Trades</p>
          </div>
          <div>
            <p className="v03-num">{k.busiestMonth}</p>
            <p className="v03-label">Busiest month</p>
          </div>
        </div>
        <p className="v03-label v03-center v03-address">{c.address}</p>
      </div>
    </div>
  );
}
