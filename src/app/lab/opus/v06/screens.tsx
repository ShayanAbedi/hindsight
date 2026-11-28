import type { ReactNode } from "react";
import type { LabContent } from "../_lab/content";
import "./styles.css";

/**
 * v06 High Score. The year as an arcade run on a CRT: pixel type,
 * scanlines, segments drawn as a row of lives, and the finale as a
 * high-score table.
 */

type C = { c: LabContent };

const pad2 = (n: number) => String(n).padStart(2, "0");

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="v06-chrome">
      <div className="v06-hud">
        <span>STAGE {pad2(current + 1)}/{pad2(total)}</span>
        <button className="v06-pause" type="button" aria-label="Pause">
          ❚❚ PAUSE
        </button>
      </div>
      <div className="v06-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : i === current ? "is-now" : ""} />
        ))}
      </div>
    </div>
  );
}

function Screen({ children, story }: { children: ReactNode; story?: { total: number; current: number } }) {
  return (
    <div className="v06 v06-screen">
      {story && <Chrome {...story} />}
      <div className="v06-content">{children}</div>
      <div className="v06-crt" aria-hidden />
    </div>
  );
}

/** Pixel bar chart: one column of stacked blocks per month. */
function PixelBars({ values, highlight, rows = 8 }: { values: number[]; highlight: number; rows?: number }) {
  const max = Math.max(1, ...values);
  return (
    <div className="v06-bars" aria-hidden>
      {values.map((v, i) => {
        const lit = Math.round((v / max) * rows);
        return (
          <div key={i} className={i === highlight ? "is-top" : ""}>
            {Array.from({ length: rows }, (_, r) => (
              <span key={r} className={rows - r <= lit ? "is-lit" : ""} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen>
      <div className="v06-hud v06-hud-landing">
        <span>1UP</span>
        <span>YEAR {c.recapYear}</span>
      </div>
      <p className="v06-brand">{c.appName}</p>
      <h1 className="v06-h1">{c.landing.headline}</h1>
      <p className="v06-body">{c.landing.sentence}</p>
      <PixelBars values={[3, 5, 4, 7, 5, 6, 4, 8, 6, 5, 4, 2]} highlight={7} rows={10} />
      <div className="v06-cta">
        <a className="v06-button" href="#connect">
          <span aria-hidden>▶</span> {c.landing.button}
        </a>
        <p className="v06-note">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  const hp = 20;
  const buys = Math.round((t.buyPct / 100) * hp);
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <p className="v06-label">{t.eyebrow}</p>
      <p className="v06-lead">{t.lead}</p>
      <p className="v06-hero">{t.totalText}</p>
      <p className="v06-unit">{t.unit}</p>
      <div className="v06-hp" aria-hidden>
        {Array.from({ length: hp }, (_, i) => (
          <span key={i} className={i < buys ? "is-buy" : "is-sell"} />
        ))}
      </div>
      <p className="v06-hp-key">
        <span className="is-buy">■ BUYS {t.buyPct}%</span>
        <span className="is-sell">SELLS {100 - t.buyPct}% ■</span>
      </p>
      <div className="v06-table">
        {t.stats.map((s) => (
          <p key={s.label}>
            <span>{s.label}</span>
            <i aria-hidden />
            <b>{s.value}</b>
          </p>
        ))}
      </div>
      <p className="v06-label v06-bars-label">Trades per month</p>
      <PixelBars values={c.year.months.map((m) => m.trades)} highlight={c.year.busiestMonth.index} rows={7} />
      <p className="v06-ticker">{t.tape.map((x) => `${x} `).join("· ")}</p>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }}>
      <p className="v06-label">{y.eyebrow}</p>
      <h2 className="v06-h2">
        YOU TRADED ON <em>{y.tradingDays}</em> DAYS.
      </h2>
      <div className="v06-levels">
        {y.months.map((m) => (
          <div key={m.index} className={`v06-level ${m.busiest ? "is-busiest" : ""}`}>
            <p>
              {m.short.toUpperCase()}
            </p>
            <div className="v06-days">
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
      <div className="v06-table v06-table-tight">
        <p>
          <span>BUSIEST MONTH</span>
          <i aria-hidden />
          <b className="is-yellow">{y.busiestMonth.name.toUpperCase()}</b>
        </p>
        <p>
          <span>{y.busiestMonth.detail}</span>
        </p>
        <p>
          <span>BUSIEST DAY</span>
          <i aria-hidden />
          <b className="is-magenta">{y.busiestDay.label.toUpperCase()}</b>
        </p>
        <p>
          <span>{y.busiestDay.detail}</span>
        </p>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <p className="v06-label">{n.eyebrow}</p>
      <p className="v06-lead">{n.lead}</p>
      <div className="v06-hero-row">
        <p className="v06-hero v06-hero-xl">{n.countText}</p>
        <p className="v06-unit">{n.unit}</p>
      </div>
      <div className="v06-items">
        {n.tickers.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      {n.fact && <p className="v06-note v06-fact">{n.fact}</p>}
      {n.said && (
        <div className="v06-dialog">
          <p className="v06-label">{n.quizLabel}</p>
          <p className="v06-said">&gt; {n.said}</p>
          <p className="v06-did">&gt; {n.did}</p>
          <span className="v06-stamp">{n.stamp}</span>
        </div>
      )}
    </Screen>
  );
}

export function Finale({ c }: C) {
  const f = c.finale;
  return (
    <Screen story={{ total: c.story.total, current: c.story.finale }}>
      <p className="v06-label">{f.eyebrow}</p>
      <p className="v06-lead">PLAYER CLASS</p>
      <h2 className="v06-archetype">{f.name}</h2>
      <div className="v06-dialog v06-dialog-roast">
        <p className="v06-roast">{f.roast}</p>
      </div>
      <div className="v06-scores">
        <p className="v06-scores-head">
          <span>HIGH SCORES</span>
        </p>
        {f.stats.map((s, i) => (
          <p key={s.label}>
            <span className="v06-rank">{i + 1}.</span>
            <span>{s.label.toUpperCase()}</span>
            <i aria-hidden />
            <b>{s.value.toUpperCase()}</b>
          </p>
        ))}
      </div>
      <p className="v06-sample">{f.sample.toUpperCase()}</p>
    </Screen>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  return (
    <div className="v06 v06-card">
      <div className="v06-content">
        <div className="v06-hud v06-hud-landing">
          <span>{c.appName.toUpperCase()}</span>
          <span>{k.coverageLabel ?? k.year}</span>
        </div>
        <p className="v06-lead">PLAYER CLASS</p>
        <h2 className="v06-archetype v06-archetype-card">{k.archetype}</h2>
        <div className="v06-dialog v06-dialog-roast">
          <p className="v06-roast v06-roast-card">{k.roast}</p>
        </div>
        <div className="v06-scores">
          <p>
            <span>TRADES</span>
            <i aria-hidden />
            <b>{k.tradesText}</b>
          </p>
          <p>
            <span>TOP 3</span>
            <i aria-hidden />
            <b>{k.tickers.join(" ")}</b>
          </p>
          <p>
            <span>BUSIEST</span>
            <i aria-hidden />
            <b>{(k.busiestMonth ?? "").toUpperCase()}</b>
          </p>
        </div>
        <PixelBars values={k.monthly} highlight={c.year.busiestMonth.index} rows={6} />
        <p className="v06-sample v06-address">{c.address.toUpperCase()}</p>
      </div>
      <div className="v06-crt" aria-hidden />
    </div>
  );
}
