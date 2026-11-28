import type { CSSProperties, ReactNode } from "react";
import { nameSize, type FinaleContent, type LabContent } from "./content";
import "./styles.css";

/**
 * r2 v04 Horizon Line. One fact per screen and a great deal of air. A
 * single hairline of the year, one tick per trade day, runs edge to edge at
 * the same height on every screen; each screen marks its own point on it.
 */

type C = { c: LabContent };

const MONTH_INITIALS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/** The year as one hairline. Ticks rise from it on trade days. */
function Horizon({ c, mark, plain }: C & { mark?: string; plain?: boolean }) {
  const days = c.year.months.flatMap((m) => m.days);
  const w = 366;
  const x = (i: number) => 12 + (i / (days.length - 1)) * w;
  const firsts = c.year.months.map((m) => days.findIndex((d) => d.iso === m.days[0].iso));
  const markIndex = mark ? days.findIndex((d) => d.iso === mark) : -1;
  return (
    <div className="r2v04-horizon" aria-hidden>
      <svg viewBox="0 0 390 70" width="390" height="70">
        <line x1="0" y1="50" x2="390" y2="50" className="r2v04-base" />
        {!plain &&
          days.map((d, i) =>
            d.trades > 0 ? (
              <line key={d.iso} x1={x(i)} x2={x(i)} y1={50} y2={50 - 8 - d.trades * 6} className={i === markIndex ? "r2v04-tick is-mark" : "r2v04-tick"} />
            ) : null,
          )}
        {markIndex >= 0 && <circle cx={x(markIndex)} cy={50 - 8 - days[markIndex].trades * 6 - 7} r="3.5" className="r2v04-mark" />}
        {plain && <circle cx={x(days.length - 1)} cy={50} r="4" className="r2v04-mark" />}
        {firsts.map((f, m) => (
          <text key={m} x={x(f)} y={66} className="r2v04-axis">
            {MONTH_INITIALS[m]}
          </text>
        ))}
      </svg>
    </div>
  );
}

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="r2v04-chrome">
      <div className="r2v04-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <button type="button" aria-label="Pause" className="r2v04-pause">
        <i />
        <i />
      </button>
    </div>
  );
}

function Screen({ children, story, horizon, page }: { children: ReactNode; story?: { total: number; current: number }; horizon: ReactNode; page?: string }) {
  return (
    <div className="r2v04 r2v04-screen">
      {story && <Chrome {...story} />}
      <div className="r2v04-above">{children}</div>
      {horizon}
      {page && <p className="r2v04-page">{page}</p>}
    </div>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen
      horizon={<Horizon c={c} plain />}
      page={c.landing.readOnly}
    >
      <p className="r2v04-label">{c.appName}</p>
      <h1 className="r2v04-h1">{c.landing.headline}</h1>
      <p className="r2v04-body">{c.landing.sentence}</p>
      <a className="r2v04-button" href="#connect">
        {c.landing.button}
        <span aria-hidden>→</span>
      </a>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }} horizon={<Horizon c={c} />} page={`${c.story.tradeCount + 1} / ${c.story.total}`}>
      <p className="r2v04-label">{t.eyebrow}</p>
      <p className="r2v04-hero">{t.totalText}</p>
      <p className="r2v04-unit">{t.unit}</p>
      <p className="r2v04-facts">
        <span className="is-blue">{t.buys} buys</span>
        <span>{t.sells} sells</span>
        <span>{t.tickers} tickers</span>
      </p>
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen
      story={{ total: c.story.total, current: c.story.yearPicture }}
      horizon={<Horizon c={c} mark={y.busiestDay.iso} />}
      page={`${c.story.yearPicture + 1} / ${c.story.total}`}
    >
      <p className="r2v04-label">{y.eyebrow}</p>
      <p className="r2v04-h2">
        {y.tradingDays} <span>days</span>
      </p>
      <div className="r2v04-rows">
        {y.months.map((m) => (
          <div key={m.index} className={m.busiest ? "is-busiest" : ""}>
            <span className="r2v04-row-name">{m.short}</span>
            <span className="r2v04-row-line">
              {m.days.map((d) => (
                <i
                  key={d.iso}
                  className={d.iso === y.busiestDay.iso ? "is-top" : d.trades > 0 ? "is-trade" : ""}
                  style={{ left: `${((d.day - 1) / 30) * 100}%`, height: d.trades > 0 ? 5 + d.trades * 3 : undefined }}
                />
              ))}
            </span>
            <span className="r2v04-row-count">{m.trades || ""}</span>
          </div>
        ))}
      </div>
      <p className="r2v04-facts">
        <span>
          Busiest month <b className="is-blue">{y.busiestMonth.name}</b>, {y.busiestMonth.detail}
        </span>
        <span>
          Busiest day <b>{y.busiestDay.label}</b>, {y.busiestDay.detail}
        </span>
      </p>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  const iso = `${c.recapYear}-11-05`;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }} horizon={<Horizon c={c} mark={iso} />} page={`${c.story.nov5 + 1} / ${c.story.total}`}>
      <p className="r2v04-label">{n.eyebrow}</p>
      <p className="r2v04-hero">
        {n.countText} <span className="r2v04-unit-inline">{n.unit}</span>
      </p>
      <p className="r2v04-sub">{n.tickers.join("   ")}</p>
      {n.fact && <p className="r2v04-body r2v04-fact">{n.fact}</p>}
      {n.said && (
        <p className="r2v04-quiz">
          <span>{n.said}</span>
          <b>{n.did}</b>
          <span className="r2v04-verdict">{n.stamp}</span>
        </p>
      )}
    </Screen>
  );
}

export function Finale({ c, f }: C & { f: FinaleContent }) {
  const size = nameSize(f.name, { max: 60, min: 38, width: 340, em: 0.55 });
  return (
    <Screen story={f.story} horizon={<Horizon c={c} plain />} page={`${f.story.current + 1} / ${f.story.total}`}>
      <p className="r2v04-label">{f.eyebrow}</p>
      <h2 className="r2v04-name" style={{ fontSize: size }}>
        {f.name}
      </h2>
      <p className="r2v04-roast">{f.roast}</p>
      <p className="r2v04-facts">
        {f.stats.map((s, i) => (
          <span key={s.label} className={i === 0 ? "is-blue" : ""}>
            {s.label} <b>{s.value}</b>
          </span>
        ))}
      </p>
      <p className="r2v04-label r2v04-sample">{f.sample}</p>
    </Screen>
  );
}

/* --- Share card: inline styles, flex only, solid fills and borders, so the image renderer can draw it. --- */

const K = { ground: "#EFEFEC", ink: "#161616", grey: "#5E5E5A", hair: "#BDBDB7", blue: "#2443D6" };
const sans: CSSProperties = { fontFamily: "var(--r2v04-display), Arial, sans-serif" };

export function ShareCard({ c }: C) {
  const k = c.card;
  const size = nameSize(k.archetype, { max: 52, min: 34, width: 330, em: 0.55 });
  const days = c.year.months.flatMap((m) => m.days);
  return (
    <div style={{ width: 390, height: 693, background: K.ground, color: K.ink, display: "flex", flexDirection: "column", padding: "30px 30px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ ...sans, fontSize: 13, fontWeight: 600 }}>{c.appName}</span>
        <span style={{ ...sans, fontSize: 13, color: K.grey }}>{k.coverageLabel ?? k.year}</span>
      </div>
      <span style={{ ...sans, fontSize: 13, color: K.grey, marginTop: 90 }}>My archetype</span>
      <span style={{ ...sans, fontSize: size, fontWeight: 500, lineHeight: 1, letterSpacing: -1.2, marginTop: 8 }}>{k.archetype}</span>
      <span style={{ ...sans, fontSize: 16, lineHeight: 1.5, marginTop: 20 }}>{k.roast}</span>
      <div style={{ display: "flex", gap: 18, marginTop: 22 }}>
        <span style={{ ...sans, fontSize: 14, color: K.blue, fontWeight: 600 }}>{k.tradesText} trades</span>
        <span style={{ ...sans, fontSize: 14 }}>Busiest {k.busiestMonth}</span>
        <span style={{ ...sans, fontSize: 14 }}>{k.tickers.join(" ")}</span>
      </div>
      <div style={{ display: "flex", position: "relative", height: 60, marginTop: "auto", marginLeft: -30, marginRight: -30, borderBottom: `1px solid ${K.ink}` }}>
        {days.map((d, i) =>
          d.trades > 0 ? (
            <div
              key={d.iso}
              style={{ position: "absolute", bottom: 0, left: 12 + (i / (days.length - 1)) * 366, width: 1, height: 8 + d.trades * 6, background: d.iso === c.year.busiestDay.iso ? K.blue : K.ink }}
            />
          ) : null,
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0 22px" }}>
        <span style={{ ...sans, fontSize: 12, color: K.grey }}>One tick per trade day, {k.year}</span>
        <span style={{ ...sans, fontSize: 12, fontWeight: 600 }}>{c.address}</span>
      </div>
    </div>
  );
}
