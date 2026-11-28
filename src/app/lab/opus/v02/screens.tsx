import type { ReactNode } from "react";
import type { LabContent } from "../_lab/content";
import "./styles.css";

/**
 * v02 Swiss Index. A visible six-column hairline grid, one fact per screen,
 * an index number on every screen and a single orange square marking the
 * thing that matters. Orange is never used for text.
 */

type C = { c: LabContent };

const pad2 = (n: number) => String(n).padStart(2, "0");

function Grid() {
  return (
    <div className="v02-grid" aria-hidden>
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} style={{ left: `calc(20px + ${i} * (100% - 40px) / 6)` }} />
      ))}
    </div>
  );
}

/** The name with the orange square glued to its last word, so it never wraps alone. */
function Marked({ text }: { text: string }) {
  const words = text.split(" ");
  const last = words.pop();
  return (
    <>
      {words.join(" ")} <span className="v02-nowrap">{last}<Mark className="v02-mark-h1" /></span>
    </>
  );
}

function Mark({ className = "" }: { className?: string }) {
  return <span className={`v02-mark ${className}`} aria-hidden />;
}

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="v02-chrome">
      <div className="v02-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <div className="v02-chrome-row">
        <span className="v02-index">
          {pad2(current + 1)} / {pad2(total)}
        </span>
        <button className="v02-pause" type="button" aria-label="Pause">
          Pause <span aria-hidden>❙❙</span>
        </button>
      </div>
    </div>
  );
}

function Screen({ children, story }: { children: ReactNode; story?: { total: number; current: number } }) {
  return (
    <div className="v02 v02-screen">
      <Grid />
      {story && <Chrome {...story} />}
      <div className="v02-content">{children}</div>
    </div>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen>
      <header className="v02-top">
        <span className="v02-brand">{c.appName}</span>
        <span className="v02-label">{c.recapYear}</span>
      </header>
      <p className="v02-label v02-kicker">{c.landing.kicker}</p>
      <h1 className="v02-h1">
        Your 2026,
        <br />
        as a story.
        <Mark className="v02-mark-h1" />
      </h1>
      <p className="v02-body">{c.landing.sentence}</p>
      <ol className="v02-contents">
        <li>
          <span>01</span>Your busiest month
        </li>
        <li>
          <span>02</span>The ticker you couldn&apos;t quit
        </li>
        <li>
          <span>03</span>What you did on Nov 5
        </li>
      </ol>
      <div className="v02-cta">
        <a className="v02-button" href="#connect">
          {c.landing.button}
          <span aria-hidden>→</span>
        </a>
        <p className="v02-note">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <p className="v02-label">{t.eyebrow}</p>
      <p className="v02-lead">{t.lead}</p>
      <p className="v02-hero">
        {t.totalText}
        <Mark className="v02-mark-hero" />
      </p>
      <p className="v02-unit">{t.unit}</p>
      <div className="v02-split" aria-hidden>
        <span style={{ width: `${t.buyPct}%` }} />
      </div>
      <div className="v02-table">
        {t.stats.map((s) => (
          <div key={s.label}>
            <p className="v02-label">{s.label}</p>
            <p className="v02-num">{s.value}</p>
          </div>
        ))}
      </div>
      <p className="v02-label v02-tape">{t.tape.join("   ")}</p>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }}>
      <p className="v02-label">{y.eyebrow}</p>
      <h2 className="v02-h2">{y.headline}</h2>
      <div className="v02-strips">
        <div className="v02-strip-head v02-label">
          <span />
          <span>1</span>
          <span>15</span>
          <span>31</span>
        </div>
        {y.months.map((m) => (
          <div key={m.index} className={`v02-strip ${m.busiest ? "is-busiest" : ""}`}>
            <span className="v02-strip-name">{m.short}</span>
            <span className="v02-strip-days">
              {Array.from({ length: 31 }, (_, i) => {
                const d = m.days[i];
                if (!d) return <i key={i} className="is-none" />;
                const cls = d.iso === y.busiestDay.iso ? "is-top" : d.trades > 0 ? "is-trade" : d.covered ? "" : "is-out";
                return <i key={i} className={cls} />;
              })}
            </span>
            <span className="v02-strip-count">{m.trades || "–"}</span>
          </div>
        ))}
      </div>
      <div className="v02-table v02-table-2">
        <div>
          <p className="v02-label">Busiest month</p>
          <p className="v02-num v02-num-md">
            <Mark className="v02-mark-inline" />
            {y.busiestMonth.name}
          </p>
          <p className="v02-small">{y.busiestMonth.detail}</p>
        </div>
        <div>
          <p className="v02-label">Busiest day</p>
          <p className="v02-num v02-num-md">{y.busiestDay.label}</p>
          <p className="v02-small">{y.busiestDay.detail}</p>
        </div>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <p className="v02-label">{n.eyebrow}</p>
      <p className="v02-lead">{n.lead}</p>
      <div className="v02-hero-row">
        <p className="v02-hero v02-hero-xl">
          {n.countText}
          <Mark className="v02-mark-hero" />
        </p>
        <p className="v02-unit">{n.unit}</p>
      </div>
      <ul className="v02-list">
        {n.tickers.map((t) => (
          <li key={t}>
            <span>{t}</span>
            <span className="v02-label">{n.action === "bought" ? "Buy" : n.action === "sold" ? "Sell" : "Trade"}</span>
          </li>
        ))}
      </ul>
      {n.fact && <p className="v02-small v02-fact">{n.fact}</p>}
      {n.said && (
        <div className="v02-quiz">
          <div className="v02-quiz-head">
            <p className="v02-label">{n.quizLabel}</p>
            <p className="v02-label v02-verdict">
              <Mark className="v02-mark-inline" />
              {n.stamp}
            </p>
          </div>
          <p className="v02-said">{n.said}</p>
          <p className="v02-did">{n.did}</p>
        </div>
      )}
    </Screen>
  );
}

export function Finale({ c }: C) {
  const f = c.finale;
  return (
    <Screen story={{ total: c.story.total, current: c.story.finale }}>
      <p className="v02-label">{f.eyebrow}</p>
      <h2 className="v02-archetype">
        <Marked text={f.name} />
      </h2>
      <p className="v02-roast">{f.roast}</p>
      <div className="v02-table v02-table-end">
        {f.stats.map((s) => (
          <div key={s.label}>
            <p className="v02-label">{s.label}</p>
            <p className={`v02-num ${s.mono ? "v02-mono" : ""}`}>{s.value}</p>
          </div>
        ))}
      </div>
      <p className="v02-label v02-sample">{f.sample}</p>
    </Screen>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  const max = Math.max(1, ...k.monthly);
  return (
    <div className="v02 v02-card">
      <Grid />
      <div className="v02-content">
        <header className="v02-top">
          <span className="v02-brand">{c.appName}</span>
          <span className="v02-label">{k.coverageLabel ?? k.year}</span>
        </header>
        <h2 className="v02-archetype v02-archetype-card">
          <Marked text={k.archetype} />
        </h2>
        <p className="v02-roast v02-roast-card">{k.roast}</p>
        <div className="v02-table">
          <div>
            <p className="v02-label">Trades</p>
            <p className="v02-num">{k.tradesText}</p>
          </div>
          <div className="v02-span2">
            <p className="v02-label">Top tickers</p>
            <p className="v02-num v02-mono v02-num-sm">{k.tickers.join(" ")}</p>
          </div>
        </div>
        <div className="v02-bars" aria-hidden>
          {k.monthly.map((m, i) => (
            <span key={i} className={k.busiestShort && i === c.year.busiestMonth.index ? "is-top" : ""} style={{ height: `${(m / max) * 100}%` }} />
          ))}
        </div>
        <div className="v02-card-foot">
          <span className="v02-label">Busiest month · {k.busiestMonth}</span>
          <span className="v02-label">{c.address}</span>
        </div>
      </div>
    </div>
  );
}
