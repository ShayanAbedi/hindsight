import type { CSSProperties, ReactNode } from "react";
import { fitName, type Content } from "./content";
import { display, text } from "./fonts";

/**
 * r2 v05 After Hours. The gallery with the lights down, to test the dark edge
 * of the territory: a charcoal wall, one lit sheet per screen holding the
 * piece, the placard in pale type beneath it, and the index's orange square
 * as the only colour. Everything is flat fills, so nothing glows.
 */
const C = {
  wall: "#1C1B19",
  sheet: "#EFEBE2",
  ink: "#1B1A18",
  pale: "#EDE8DD",
  grey: "#A8A296",
  hair: "rgba(237,232,221,0.24)",
  line: "#C9C3B6",
  orange: "#E8480F",
} as const;

const D = display.className;
const T = text.className;
const MARGIN = 28;
const WIDE = 390 - MARGIN * 2;

const meta: CSSProperties = { fontSize: 12.5, lineHeight: 1.4, margin: 0, color: C.grey };
const body: CSSProperties = { fontSize: 15.5, lineHeight: 1.45, margin: 0, color: C.pale };

function Mark({ size = 12, style }: { size?: number; style?: CSSProperties }) {
  return <span aria-hidden style={{ display: "flex", width: size, height: size, background: C.orange, flex: "none", ...style }} />;
}

function Wall({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div className={T} style={{ width: 390, height, background: C.wall, color: C.pale, display: "flex", flexDirection: "column" }}>
      {chrome}
      <div style={{ padding: chrome ? `20px ${MARGIN}px 26px` : `28px ${MARGIN}px 26px`, flexGrow: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>{children}</div>
    </div>
  );
}

/** Story chrome: pale segments on the dark wall, the live one orange, and a text pause. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ padding: `16px ${MARGIN}px 0` }}>
      <div style={{ display: "flex", gap: 4 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 2, background: i < at ? C.pale : C.hair, position: "relative" }}>
            {i === at && <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "58%", background: C.orange }} />}
          </span>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 11 }}>
        <p style={{ ...meta, fontSize: 12 }}>
          Room {at + 1} of {total}
        </p>
        <p role="img" aria-label="Pause" style={{ ...meta, fontSize: 12, color: C.pale, display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ display: "flex", gap: 3 }}>
            <i style={{ width: 2, height: 10, background: C.pale }} />
            <i style={{ width: 2, height: 10, background: C.pale }} />
          </span>
          Pause
        </p>
      </div>
    </div>
  );
}

/** The lit sheet: the one light surface on the wall, holding the piece. */
function Sheet({ height, width = WIDE, children, pad = 16 }: { height: number; width?: number; children: ReactNode; pad?: number }) {
  return <div style={{ width, height, background: C.sheet, color: C.ink, padding: pad, boxSizing: "border-box", display: "flex", flexDirection: "column", flex: "none" }}>{children}</div>;
}

function Placard({ title, detail, children }: { title: string; detail: string; children?: ReactNode }) {
  return (
    <div style={{ borderTop: `1px solid ${C.pale}`, paddingTop: 11, display: "flex", flexDirection: "column" }}>
      <p className={D} style={{ fontSize: 25, lineHeight: 1.1, margin: 0 }}>{title}</p>
      <p style={{ ...meta, marginTop: 4 }}>{detail}</p>
      {children}
    </div>
  );
}

function Figures({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div style={{ display: "flex", marginTop: 13 }}>
      {items.map((it) => (
        <div key={it.label} style={{ flexGrow: 1, flexBasis: 0, minWidth: 0 }}>
          <p className={D} style={{ fontSize: 34, lineHeight: 1, margin: 0 }}>{it.value}</p>
          <p style={{ ...meta, marginTop: 5 }}>{it.label}</p>
        </div>
      ))}
    </div>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Wall>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <p style={{ ...meta, color: C.pale, fontWeight: 600 }}>{c.app}</p>
        <p style={meta}>{c.year}</p>
      </div>
      <h1 className={D} style={{ fontSize: 78, lineHeight: 0.96, fontWeight: 400, letterSpacing: "-0.015em", margin: "58px 0 0" }}>
        {c.landing.lead}
        <br />
        {c.landing.tail}
      </h1>
      <p style={{ ...body, fontSize: 17, marginTop: 22, maxWidth: 296 }}>{c.landing.support}</p>

      <div style={{ display: "flex", gap: 18, alignItems: "flex-end", marginTop: 44 }}>
        <Sheet height={140} width={114}>
          <Mark size={13} style={{ margin: "auto" }} />
        </Sheet>
        <div style={{ flex: 1, borderTop: `1px solid ${C.pale}`, paddingTop: 10 }}>
          <p className={D} style={{ fontSize: 21, lineHeight: 1.1, margin: 0 }}>Untitled (your year)</p>
          <p style={{ ...meta, marginTop: 4 }}>{c.year}. Lit once you connect.</p>
        </div>
      </div>

      <div style={{ marginTop: "auto" }}>
        <div style={{ background: C.sheet, color: C.ink, padding: "19px 20px", fontSize: 16, fontWeight: 600, display: "flex", justifyContent: "space-between" }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <p style={{ ...meta, marginTop: 12 }}>{c.landing.trust}</p>
      </div>
    </Wall>
  );
}

export function TradeCount({ c }: { c: Content }) {
  const { raw } = c.trades;
  return (
    <Wall chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <Sheet height={214} pad={15}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6.4, width: 15 * 20.4, alignContent: "flex-start" }}>
          {Array.from({ length: raw.trades }, (_, i) => (
            <i key={i} style={{ width: 14, height: 14, boxSizing: "border-box", borderRadius: 7, background: i < raw.buys ? C.ink : "transparent", border: `1.4px solid ${C.ink}` }} />
          ))}
        </div>
      </Sheet>

      <p style={{ ...body, fontSize: 17, marginTop: 28 }}>You made</p>
      <div style={{ display: "flex", alignItems: "flex-start", marginTop: 6 }}>
        <p className={D} style={{ fontSize: 178, lineHeight: 0.8, letterSpacing: "-0.03em", margin: "0 0 0 -5px" }}>{c.trades.total}</p>
        <Mark size={14} style={{ marginTop: 12, marginLeft: 10 }} />
      </div>
      <p className={D} style={{ fontSize: 50, lineHeight: 1, margin: "8px 0 0" }}>{c.trades.unit}.</p>

      <div style={{ marginTop: "auto" }}>
        <Placard title={`${c.trades.total} marks, one per trade`} detail={`${c.year}. Filled bought, open sold.`}>
          <Figures
            items={[
              { label: "buys", value: c.trades.buys },
              { label: "sells", value: c.trades.sells },
              { label: "tickers traded", value: c.trades.tickers },
            ]}
          />
        </Placard>
      </div>
    </Wall>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  const cell = 10.2;
  return (
    <Wall chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <p style={{ ...body, fontSize: 17 }}>You traded on</p>
      <p className={D} style={{ fontSize: 70, lineHeight: 0.94, margin: "4px 0 0", letterSpacing: "-0.015em" }}>{calendar.tradingDays} days.</p>

      <div style={{ marginTop: 20 }}>
        <Sheet height={404} pad={15}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignContent: "space-between", flexGrow: 1 }}>
            {calendar.months.map((m) => (
              <div key={m.index} style={{ width: 7 * cell + 6 * 2 }}>
                <p style={{ fontSize: 10.5, lineHeight: 1, fontWeight: m.busiest ? 700 : 500, letterSpacing: "0.03em", margin: 0, color: m.busiest ? C.ink : "#5F5B53", display: "flex", justifyContent: "space-between" }}>
                  <span>{m.long}</span>
                  <span>{m.trades}</span>
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 2, marginTop: 5 }}>
                  {Array.from({ length: m.lead }, (_, i) => (
                    <i key={`l${i}`} style={{ width: cell, height: cell }} />
                  ))}
                  {m.days.map((n, d) => {
                    const peak = m.index === calendar.busiestDay.month && d + 1 === calendar.busiestDay.day;
                    return <i key={d} style={{ width: cell, height: cell, boxSizing: "border-box", borderRadius: peak ? 0 : cell, background: peak ? C.orange : n ? C.ink : "transparent", border: `1px solid ${peak ? C.orange : n ? C.ink : C.line}` }} />;
                  })}
                </div>
              </div>
            ))}
          </div>
        </Sheet>
      </div>

      <div style={{ marginTop: "auto" }}>
        <Placard title="Calendar, lit" detail={`${c.year}. One dot per trade day.`}>
          <div style={{ display: "flex", marginTop: 12 }}>
            <div style={{ flex: 1 }}>
              <p style={meta}>Busiest month</p>
              <p className={D} style={{ fontSize: 32, lineHeight: 1.1, margin: 0 }}>{calendar.busiestMonth.name}</p>
              <p style={{ ...body, fontSize: 14 }}>{calendar.busiestMonth.trades} trades</p>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ ...meta, display: "flex", alignItems: "center", gap: 6 }}>
                <Mark size={8} />
                Busiest day
              </p>
              <p className={D} style={{ fontSize: 32, lineHeight: 1.1, margin: 0 }}>{calendar.busiestDay.label}</p>
              <p style={{ ...body, fontSize: 14 }}>{calendar.busiestDay.trades} trades</p>
            </div>
          </div>
        </Placard>
      </div>
    </Wall>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5, calendar } = c;
  const month = calendar.months[10];
  const cell = (WIDE - 32 - (month.days.length - 1) * 2) / month.days.length;
  return (
    <Wall chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <p style={{ ...body, fontSize: 17 }}>On {nov5.date}, you made</p>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16, marginTop: 6 }}>
        <div style={{ display: "flex", alignItems: "flex-start" }}>
          <p className={D} style={{ fontSize: 178, lineHeight: 0.8, margin: "0 0 0 -3px" }}>{nov5.count}</p>
          <Mark size={14} style={{ marginTop: 12, marginLeft: 8 }} />
        </div>
        <p className={D} style={{ fontSize: 58, lineHeight: 1, margin: "0 0 -6px" }}>{nov5.verb}.</p>
      </div>

      <div style={{ marginTop: 30 }}>
        <Sheet height={196}>
          <p style={{ fontSize: 11, lineHeight: 1, fontWeight: 600, letterSpacing: "0.03em", margin: 0, display: "flex", justifyContent: "space-between" }}>
            <span>{month.long}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Mark size={8} />
              {nov5.date}
            </span>
          </p>
          <div style={{ display: "flex", gap: 2, marginTop: 14, alignItems: "flex-end", height: 48 }}>
            {month.days.map((n, d) => {
              const here = d + 1 === 5;
              return <i key={d} style={{ width: cell, height: here ? 48 : n ? 24 : 1, background: here ? C.orange : n ? C.ink : C.line }} />;
            })}
          </div>
          <p className={D} style={{ fontSize: 33, lineHeight: 1, margin: "auto 0 0", letterSpacing: "0.02em" }}>{nov5.tickers.join("   ")}</p>
        </Sheet>
      </div>

      <div style={{ marginTop: "auto" }}>
        <Placard title={nov5.title} detail={`${nov5.date}, ${c.year}.`}>
          <p style={{ ...body, marginTop: 10 }}>{nov5.fact}</p>
          <div style={{ marginTop: 12, paddingLeft: 12, borderLeft: `2px solid ${C.orange}`, display: "flex", flexDirection: "column" }}>
            <p style={{ ...body, color: C.grey }}>{nov5.said}</p>
            <p style={{ ...body, fontWeight: 600 }}>{nov5.did}</p>
          </div>
        </Placard>
      </div>
    </Wall>
  );
}

function NameSheet({ name, height, max }: { name: string; height: number; max: number }) {
  return (
    <Sheet height={height} pad={20}>
      <Mark size={13} />
      <p className={D} style={{ fontSize: fitName(name, WIDE - 44, max, 0.52), lineHeight: 0.96, letterSpacing: "-0.015em", margin: "auto 0 0" }}>{name}</p>
    </Sheet>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Wall chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <p style={{ ...body, fontSize: 17 }}>Your archetype</p>
      <div style={{ marginTop: 14 }}>
        <NameSheet name={finale.archetype} height={318} max={88} />
      </div>
      <div style={{ marginTop: 24 }}>
        <Placard title={finale.archetype} detail={`${c.year}. Portrait of a year, from the account.`}>
          <p style={{ ...body, fontSize: 16.5, marginTop: 12 }}>{finale.roast}</p>
        </Placard>
      </div>
      <div style={{ marginTop: "auto", borderTop: `1px solid ${C.hair}` }}>
        <Figures items={finale.stats} />
      </div>
    </Wall>
  );
}

/** Share card: flex layout, solid fills, borders and text only. */
export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Wall height={693}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <p style={{ ...meta, color: C.pale, fontWeight: 600 }}>{c.app}</p>
        <p style={meta}>My {c.year} archetype</p>
      </div>
      <div style={{ marginTop: 16, display: "flex" }}>
        <NameSheet name={card.archetype} height={244} max={78} />
      </div>
      <p style={{ ...body, fontSize: 15, marginTop: 18 }}>{card.roast}</p>

      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", borderTop: `1px solid ${C.pale}`, paddingTop: 11 }}>
          <div style={{ width: 84, flex: "none" }}>
            <p className={D} style={{ fontSize: 31, lineHeight: 1, margin: 0 }}>{card.trades}</p>
            <p style={{ ...meta, marginTop: 5 }}>Trades</p>
          </div>
          <div style={{ flexGrow: 1 }}>
            <p style={{ fontSize: 14.5, lineHeight: "31px", fontWeight: 600, letterSpacing: "0.04em", margin: 0 }}>{card.tickers.join(" · ")}</p>
            <p style={{ ...meta, marginTop: 5 }}>Top three</p>
          </div>
          <div style={{ flex: "none" }}>
            <p className={D} style={{ fontSize: 31, lineHeight: 1, margin: 0 }}>{card.busiestMonth}</p>
            <p style={{ ...meta, marginTop: 5 }}>Busiest month</p>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 14 }}>
          <p style={meta}>Make yours</p>
          <p style={{ fontSize: 13.5, fontWeight: 600, margin: 0 }}>{card.address}</p>
        </div>
      </div>
    </Wall>
  );
}
