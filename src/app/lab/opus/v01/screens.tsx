import type { ReactNode } from "react";
import type { LabContent } from "../_lab/content";
import "./styles.css";

/**
 * v01 Till Receipt. Every screen is a strip of thermal paper on a warm
 * counter, torn at both ends. Totals print in red; the barcode is built from
 * the person's trade days.
 */

type C = { c: LabContent };

const PAPER = "#FBF9F4";

/** A torn edge: a row of teeth as an SVG polygon, so it prints crisply. */
function Tear({ edge }: { edge: "top" | "bottom" }) {
  const w = 340;
  const tooth = 10;
  const h = 7;
  const pts: string[] = [];
  for (let x = 0; x <= w; x += tooth) {
    pts.push(`${x},${edge === "bottom" ? 0 : h}`, `${x + tooth / 2},${edge === "bottom" ? h : 0}`);
  }
  const poly = edge === "bottom" ? `0,0 ${pts.join(" ")} ${w},0` : `0,${h} ${pts.join(" ")} ${w},${h}`;
  return (
    <svg className={`v01-tear v01-tear-${edge}`} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <polygon points={poly} fill={PAPER} />
    </svg>
  );
}

function Paper({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`v01-paper ${className}`}>
      <Tear edge="top" />
      <div className="v01-paper-body">{children}</div>
      <Tear edge="bottom" />
    </div>
  );
}

/** Story chrome: segments printed as a strip of ticket stubs, and a pause key. */
function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="v01-chrome">
      <div className="v01-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : i === current ? "is-now" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <button className="v01-pause" type="button" aria-label="Pause">
        <span />
        <span />
      </button>
    </div>
  );
}

function Line({ k, v, strong }: { k: ReactNode; v: ReactNode; strong?: boolean }) {
  return (
    <p className={`v01-line ${strong ? "is-strong" : ""}`}>
      <span>{k}</span>
      <span className="v01-dots" aria-hidden />
      <span>{v}</span>
    </p>
  );
}

/** One bar per covered day of the year; trade days print, thicker for busier days. */
function Barcode({ c, height = 46 }: C & { height?: number }) {
  const days = c.year.months.flatMap((m) => m.days);
  const w = days.length;
  return (
    <svg className="v01-barcode" viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" aria-hidden style={{ height }}>
      {days.map((d, i) =>
        d.trades > 0 ? (
          <rect key={d.iso} x={i} y={0} width={0.55 + (d.trades / c.year.maxDay) * 1.6} height={height} fill="currentColor" />
        ) : null,
      )}
    </svg>
  );
}

function Screen({ children, story }: { children: ReactNode; story?: { total: number; current: number } }) {
  return (
    <div className="v01 v01-screen">
      {story && <Chrome {...story} />}
      {children}
    </div>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen>
      <Paper className="v01-paper-landing">
        <header className="v01-head">
          <p className="v01-brand">{c.appName}</p>
          <p className="v01-small">{c.landing.kicker} · {c.recapYear}</p>
        </header>
        <hr className="v01-rule" />
        <h1 className="v01-h1">{c.landing.headline}</h1>
        <p className="v01-body">{c.landing.sentence}</p>
        <hr className="v01-rule" />
        <div className="v01-items">
          <Line k="Busiest month" v="?" />
          <Line k="Ticker you couldn't quit" v="?" />
          <Line k="Nov 5" v="?" />
        </div>
        <a className="v01-button" href="#connect">
          {c.landing.button} <span aria-hidden>→</span>
        </a>
        <p className="v01-readonly">
          <span className="v01-check" aria-hidden>✓</span> {c.landing.readOnly}
        </p>
        <p className="v01-thanks">** Keep this receipt **</p>
      </Paper>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <Paper>
        <p className="v01-small v01-center">{t.eyebrow}</p>
        <hr className="v01-rule" />
        <p className="v01-lead">{t.lead}</p>
        <p className="v01-hero">{t.totalText}</p>
        <p className="v01-unit">{t.unit}</p>
        <hr className="v01-rule" />
        <div className="v01-items">
          <Line k={`${t.stats[0].label}`} v={`${t.stats[0].value}  @ ${t.buyPct}%`} />
          <Line k={`${t.stats[1].label}`} v={`${t.stats[1].value}  @ ${100 - t.buyPct}%`} />
          <Line k={`${t.stats[2].label} traded`} v={t.stats[2].value} />
        </div>
        <div className="v01-split" aria-hidden>
          <span style={{ width: `${t.buyPct}%` }} />
          <span />
        </div>
        <p className="v01-split-key">
          <span>Buys {t.buyPct}%</span>
          <span>Sells {100 - t.buyPct}%</span>
        </p>
        <hr className="v01-rule v01-rule-double" />
        <Line k="Total trades" v={t.totalText} strong />
        <div className="v01-foot">
          <Barcode c={c} />
          <p className="v01-small v01-center">{t.tape.join("  ")}</p>
        </div>
      </Paper>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }}>
      <Paper>
        <p className="v01-small v01-center">{y.eyebrow}</p>
        <hr className="v01-rule" />
        <h2 className="v01-h2">
          You traded on <em>{y.tradingDays}</em> days.
        </h2>
        <div className="v01-cal">
          {y.months.map((m) => (
            <div key={m.index} className={`v01-month ${m.busiest ? "is-busiest" : ""}`}>
              <p>{m.short}</p>
              <div className="v01-days">
                {Array.from({ length: m.leadMon }, (_, i) => (
                  <span key={`l${i}`} className="is-blank" />
                ))}
                {m.days.map((d) => (
                  <span
                    key={d.iso}
                    className={d.iso === y.busiestDay.iso ? "is-top" : d.trades > 0 ? "is-trade" : d.covered ? "" : "is-out"}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <hr className="v01-rule v01-rule-double" />
        <Line k="Busiest month" v={`${y.busiestMonth.name} (${y.busiestMonth.trades})`} strong />
        <Line k="Busiest day" v={`${y.busiestDay.label} (${y.busiestDay.trades})`} strong />
        <p className="v01-legend">
          <span className="v01-key is-trade" /> trade day <span className="v01-key is-top" /> busiest day <span className="v01-key" /> no trades
        </p>
      </Paper>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <Paper>
        <p className="v01-small v01-center">{n.eyebrow}</p>
        <hr className="v01-rule" />
        <p className="v01-lead">{n.lead}</p>
        <div className="v01-hero-row">
          <p className="v01-hero v01-hero-xl">{n.countText}</p>
          <p className="v01-unit">{n.unit}</p>
        </div>
        <div className="v01-items">
          {n.tickers.map((t) => (
            <Line key={t} k={t} v={n.action === "bought" ? "BUY" : n.action === "sold" ? "SELL" : "TRADE"} />
          ))}
        </div>
        {n.fact && <p className="v01-fact">{n.fact}</p>}
        {n.said && (
          <div className="v01-quiz">
            <p className="v01-small">{n.quizLabel}</p>
            <p className="v01-said">{n.said}</p>
            <p className="v01-did">{n.did}</p>
            <span className={`v01-stamp ${n.matches ? "is-match" : ""}`}>{n.stamp}</span>
          </div>
        )}
      </Paper>
    </Screen>
  );
}

export function Finale({ c }: C) {
  const f = c.finale;
  return (
    <Screen story={{ total: c.story.total, current: c.story.finale }}>
      <Paper>
        <p className="v01-small v01-center">{f.eyebrow}</p>
        <hr className="v01-rule" />
        <p className="v01-lead">Customer type</p>
        <h2 className="v01-archetype">{f.name}</h2>
        <p className="v01-roast">“{c.finale.roast}”</p>
        <hr className="v01-rule v01-rule-double" />
        <div className="v01-items">
          {f.stats.map((s) => (
            <Line key={s.label} k={s.label} v={s.value} strong />
          ))}
        </div>
        <div className="v01-foot">
          <Barcode c={c} />
          <p className="v01-thanks">Thank you. Come again.</p>
          <span className="v01-sample">{f.sample}</span>
        </div>
      </Paper>
    </Screen>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  return (
    <div className="v01 v01-card">
      <Paper className="v01-paper-card">
        <header className="v01-head">
          <p className="v01-brand">{c.appName}</p>
          <p className="v01-small">Receipt for {k.year}{k.coverageLabel ? ` · ${k.coverageLabel}` : ""}</p>
        </header>
        <hr className="v01-rule" />
        <h2 className="v01-archetype v01-archetype-card">{k.archetype}</h2>
        <p className="v01-roast v01-roast-card">“{k.roast}”</p>
        <hr className="v01-rule v01-rule-double" />
        <div className="v01-items">
          <Line k="Trades" v={k.tradesText} strong />
          <Line k="Top tickers" v={k.tickers.join(" ")} />
          {k.busiestMonth && <Line k="Busiest month" v={k.busiestMonth} />}
        </div>
        <div className="v01-foot">
          <Barcode c={c} height={40} />
          <p className="v01-small v01-center">{c.address}</p>
        </div>
      </Paper>
    </div>
  );
}
