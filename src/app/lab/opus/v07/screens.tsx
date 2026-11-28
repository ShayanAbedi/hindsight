import type { ReactNode } from "react";
import type { LabContent } from "../_lab/content";
import "./styles.css";

/**
 * v07 Blueprint Sheet. Each screen is a drafting sheet: cobalt grid paper,
 * a drawing border, white linework, dimension lines that measure the hero
 * numbers and a title block in the corner.
 */

type C = { c: LabContent };

const pad2 = (n: number) => String(n).padStart(2, "0");

/** A horizontal dimension line with arrowheads, extension ticks and a centred label. */
function Dim({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`v07-dim ${className}`}>
      <span className="v07-dim-line" aria-hidden />
      <span className="v07-dim-label">{label}</span>
    </div>
  );
}

/** A lettered marker, as on a drawing: a circle with a reference letter. */
function Ref({ id }: { id: string }) {
  return <span className="v07-ref">{id}</span>;
}

function Chrome({ total, current }: { total: number; current: number }) {
  return (
    <div className="v07-chrome">
      <div className="v07-segs" aria-label={`Slide ${current + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < current ? "is-done" : ""}>
            {i === current && <i style={{ width: "58%" }} />}
          </span>
        ))}
      </div>
      <button className="v07-pause" type="button" aria-label="Pause">
        <span />
        <span />
      </button>
    </div>
  );
}

function TitleBlock({ rows, sheet, sheetLabel = "Sheet" }: { rows: { k: string; v: string; hi?: boolean }[]; sheet: string; sheetLabel?: string }) {
  return (
    <div className="v07-tb">
      {rows.map((r) => (
        <div key={r.k} className={r.hi ? "is-hi" : ""}>
          <span>{r.k}</span>
          <b className={r.v.length > 6 ? "is-long" : ""}>{r.v}</b>
        </div>
      ))}
      <div className="v07-tb-sheet">
        <span>{sheetLabel}</span>
        <b>{sheet}</b>
      </div>
    </div>
  );
}

function Screen({ children, story, className = "" }: { children: ReactNode; story?: { total: number; current: number }; className?: string }) {
  return (
    <div className={`v07 v07-screen ${className}`}>
      <div className="v07-border" aria-hidden />
      {story && <Chrome {...story} />}
      <div className="v07-content">{children}</div>
    </div>
  );
}

export function Landing({ c }: C) {
  return (
    <Screen className="is-landing">
      <header className="v07-top">
        <span className="v07-brand">{c.appName}</span>
        <span className="v07-anno">DWG {c.recapYear}</span>
      </header>
      <p className="v07-anno v07-kicker">{c.landing.kicker}</p>
      <h1 className="v07-h1">{c.landing.headline}</h1>
      <p className="v07-body">{c.landing.sentence}</p>
      <div className="v07-figure" aria-hidden>
        <div className="v07-device">
          <div className="v07-device-bars">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className={i < 3 ? "is-done" : ""} />
            ))}
          </div>
          <span className="v07-device-x" />
        </div>
        <div className="v07-vdim">
          <span className="v07-anno">16</span>
        </div>
        <Dim label="9" className="v07-dim-device" />
        <p className="v07-anno v07-figure-note">
          <Ref id="1" /> One-minute recap, 9:16
        </p>
      </div>
      <div className="v07-cta">
        <a className="v07-button" href="#connect">
          {c.landing.button}
          <span aria-hidden>→</span>
        </a>
        <p className="v07-note">{c.landing.readOnly}</p>
      </div>
    </Screen>
  );
}

export function TradeCount({ c }: C) {
  const t = c.trades;
  return (
    <Screen story={{ total: c.story.total, current: c.story.tradeCount }}>
      <p className="v07-anno">{t.eyebrow}</p>
      <p className="v07-lead">{t.lead}</p>
      <div className="v07-hero-wrap">
        <p className="v07-hero">{t.totalText}</p>
        <Dim label={`${t.totalText} ${t.unit.replace(".", "").toUpperCase()}`} />
      </div>
      <p className="v07-unit">{t.unit}</p>
      <div className="v07-split">
        <div style={{ width: `${t.buyPct}%` }}>
          <Dim label={`${t.buys} BUYS`} className="v07-dim-sm" />
          <span className="v07-split-bar is-buy" />
        </div>
        <div style={{ flex: 1 }}>
          <Dim label={`${t.sells} SELLS`} className="v07-dim-sm" />
          <span className="v07-split-bar is-sell" />
        </div>
      </div>
      <p className="v07-anno v07-parts">
        <Ref id="A" /> Most traded: {t.tape.join(", ")}
      </p>
      <TitleBlock
        sheet={`${pad2(c.story.tradeCount + 1)}/${pad2(c.story.total)}`}
        rows={t.stats.map((s, i) => ({ k: s.label, v: s.value, hi: i === 0 }))}
      />
    </Screen>
  );
}

export function YearPicture({ c }: C) {
  const y = c.year;
  return (
    <Screen story={{ total: c.story.total, current: c.story.yearPicture }}>
      <p className="v07-anno">{y.eyebrow}</p>
      <h2 className="v07-h2">
        You traded on <em>{y.tradingDays}</em> days.
      </h2>
      <div className="v07-cal">
        {y.months.map((m) => (
          <div key={m.index} className={`v07-month ${m.busiest ? "is-busiest" : ""}`}>
            <p>
              {m.short}
              {m.busiest && <Ref id="A" />}
              {m.days.some((d) => d.iso === y.busiestDay.iso) && <Ref id="B" />}
            </p>
            <div className="v07-days">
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
      <div className="v07-callouts">
        <p>
          <Ref id="A" />
          <span className="v07-anno">Busiest month</span>
          <b>{y.busiestMonth.name}</b>
          <span className="v07-anno">{y.busiestMonth.detail}</span>
        </p>
        <p>
          <Ref id="B" />
          <span className="v07-anno">Busiest day</span>
          <b className="is-orange">{y.busiestDay.label}</b>
          <span className="v07-anno">{y.busiestDay.detail}</span>
        </p>
      </div>
    </Screen>
  );
}

export function Nov5({ c }: C) {
  const n = c.nov5;
  return (
    <Screen story={{ total: c.story.total, current: c.story.nov5 }}>
      <p className="v07-anno">{n.eyebrow}</p>
      <p className="v07-lead">{n.lead}</p>
      <div className="v07-hero-row">
        <div className="v07-vdim v07-vdim-hero">
          <span className="v07-anno">{n.countText}</span>
        </div>
        <p className="v07-hero v07-hero-xl">{n.countText}</p>
        <p className="v07-unit">{n.unit}</p>
      </div>
      <table className="v07-bom">
        <thead>
          <tr>
            <th>Item</th>
            <th>Ticker</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {n.tickers.map((t, i) => (
            <tr key={t}>
              <td>{i + 1}</td>
              <td>{t}</td>
              <td>{n.action === "bought" ? "Buy" : n.action === "sold" ? "Sell" : "Trade"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {n.fact && (
        <p className="v07-note v07-fact">
          <b>Note 1.</b> {n.fact}
        </p>
      )}
      {n.said && (
        <div className="v07-rev">
          <p className="v07-anno">{n.quizLabel} · revision</p>
          <p className="v07-said">
            <span className="v07-anno">Rev A</span> {n.said}
          </p>
          <p className="v07-did">
            <span className="v07-anno">Rev B</span> {n.did}
          </p>
          <span className="v07-stamp">{n.stamp}</span>
        </div>
      )}
    </Screen>
  );
}

export function Finale({ c }: C) {
  const f = c.finale;
  return (
    <Screen story={{ total: c.story.total, current: c.story.finale }}>
      <p className="v07-anno">{f.eyebrow}</p>
      <p className="v07-anno v07-spec">Specification</p>
      <h2 className="v07-archetype">{f.name}</h2>
      <Dim label="Archetype" className="v07-dim-sm" />
      <p className="v07-roast">{f.roast}</p>
      <p className="v07-anno v07-sample">{f.sample}</p>
      <TitleBlock
        sheet={`${pad2(c.story.finale + 1)}/${pad2(c.story.total)}`}
        rows={f.stats.map((s, i) => ({ k: s.label, v: s.value, hi: i === 0 }))}
      />
    </Screen>
  );
}

export function ShareCard({ c }: C) {
  const k = c.card;
  return (
    <div className="v07 v07-card">
      <div className="v07-border" aria-hidden />
      <div className="v07-content">
        <header className="v07-top">
          <span className="v07-brand">{c.appName}</span>
          <span className="v07-anno">{k.coverageLabel ?? `DWG ${k.year}`}</span>
        </header>
        <p className="v07-anno v07-spec">Specification</p>
        <h2 className="v07-archetype v07-archetype-card">{k.archetype}</h2>
        <Dim label="Archetype" className="v07-dim-sm" />
        <p className="v07-roast v07-roast-card">{k.roast}</p>
        <TitleBlock
          sheet={c.address}
          sheetLabel="Address"
          rows={[
            { k: "Trades", v: k.tradesText, hi: true },
            { k: "Busiest", v: k.busiestShort ?? "" },
            { k: "Top 3", v: k.tickers.join(" ") },
          ]}
        />
      </div>
    </div>
  );
}
