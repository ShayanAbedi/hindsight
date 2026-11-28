import type { CSSProperties, ReactNode } from "react";
import type { Content } from "./content";
import { display, text } from "./fonts";

/**
 * v03 Gallery Placard. A white wall, one framed piece and the placard beside
 * it. Quiet: black text, one blue. Signature: every screen hangs a framed
 * composition drawn from the numbers, with a museum placard that reads them out.
 */
const C = {
  wall: "#F6F5F1",
  canvas: "#FDFDFB",
  ink: "#1B1B1A",
  grey: "#63615C",
  hair: "#D5D2C9",
  blue: "#1E3BE0",
} as const;

const D = display.className;
const T = text.className;

const meta: CSSProperties = { fontSize: 13, lineHeight: 1.45, color: C.grey, margin: 0 };
const body: CSSProperties = { fontSize: 15, lineHeight: 1.45, color: C.ink, margin: 0 };

function Wall({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div className={T} style={{ width: 390, height, background: C.wall, color: C.ink, display: "flex", flexDirection: "column" }}>
      {chrome}
      <div style={{ padding: chrome ? "22px 30px 28px" : "30px 30px 28px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>{children}</div>
    </div>
  );
}

/** Story chrome: hairline segments and a small text pause control. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ padding: "16px 30px 0" }}>
      <div style={{ display: "flex", gap: 4 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 2, background: i < at ? C.ink : C.hair, position: "relative" }}>
            {i === at && <span style={{ position: "absolute", inset: 0, width: "58%", background: C.blue }} />}
          </span>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
        <p style={{ ...meta, fontSize: 12 }}>
          Room {at + 1} of {total}
        </p>
        <p role="img" aria-label="Pause" style={{ ...meta, fontSize: 12, color: C.ink, display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ display: "flex", gap: 3 }}>
            <i style={{ width: 2, height: 10, background: C.ink }} />
            <i style={{ width: 2, height: 10, background: C.ink }} />
          </span>
          Pause
        </p>
      </div>
    </div>
  );
}

/** A thin black frame, a white mat, and the piece. */
function Frame({ width, height, children, mat = 14 }: { width: number; height: number; children: ReactNode; mat?: number }) {
  return (
    <div style={{ width, height, border: `3px solid ${C.ink}`, background: "#FFFFFF", padding: mat, boxShadow: "0 22px 28px -18px rgba(27,27,26,0.42), 0 2px 4px rgba(27,27,26,0.12)", boxSizing: "border-box", flex: "none" }}>
      <div style={{ width: "100%", height: "100%", background: C.canvas, boxShadow: "inset 0 0 0 1px rgba(27,27,26,0.1)", position: "relative", overflow: "hidden" }}>{children}</div>
    </div>
  );
}

/** The placard: title, a line of catalogue detail, then the reading. */
function Placard({ title, detail, children }: { title: ReactNode; detail: string; children?: ReactNode }) {
  return (
    <div style={{ borderTop: `1px solid ${C.ink}`, paddingTop: 12 }}>
      <p className={D} style={{ fontSize: 27, lineHeight: 1.08, fontStyle: "italic", margin: 0 }}>{title}</p>
      <p style={{ ...meta, marginTop: 4 }}>{detail}</p>
      {children}
    </div>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Wall>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <p style={{ ...meta, color: C.ink, fontWeight: 600 }}>{c.app}</p>
        <p style={meta}>{c.year}</p>
      </div>

      <h1 className={D} style={{ fontSize: 84, lineHeight: 0.94, fontWeight: 400, margin: "56px 0 0", letterSpacing: "-0.015em" }}>
        Your {c.year},
        <br />
        <i>as a story.</i>
      </h1>
      <p style={{ ...body, fontSize: 17, marginTop: 22, maxWidth: 290 }}>{c.landing.support}</p>

      <div style={{ display: "flex", gap: 18, alignItems: "flex-end", marginTop: 46 }}>
        <Frame width={124} height={152} mat={10}>
          <i style={{ position: "absolute", left: "50%", top: "50%", width: 12, height: 12, margin: -6, borderRadius: 6, background: C.blue }} />
        </Frame>
        <div style={{ flex: 1, borderTop: `1px solid ${C.ink}`, paddingTop: 10 }}>
          <p className={D} style={{ fontSize: 21, lineHeight: 1.1, fontStyle: "italic", margin: 0 }}>Untitled (your year)</p>
          <p style={{ ...meta, marginTop: 4 }}>{c.year}. Trades on canvas. Hangs here once you connect.</p>
        </div>
      </div>

      <div style={{ marginTop: "auto" }}>
        <div style={{ background: C.ink, color: C.wall, padding: "19px 20px", fontSize: 16, fontWeight: 600, display: "flex", justifyContent: "space-between" }}>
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
  const cols = 15;
  const marks = Array.from({ length: raw.trades }, (_, i) => i < raw.buys);
  return (
    <Wall chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 6 }}>
        <Frame width={300} height={236}>
          <div style={{ position: "absolute", inset: 14, display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 4, alignContent: "center" }}>
            {marks.map((buy, i) => (
              <i key={i} style={{ aspectRatio: "1", borderRadius: "50%", background: buy ? C.blue : "transparent", boxShadow: buy ? "none" : `inset 0 0 0 1.5px ${C.ink}` }} />
            ))}
          </div>
        </Frame>
      </div>

      <div style={{ marginTop: 30 }}>
        <p style={{ ...body, fontSize: 17 }}>You made</p>
        <p className={D} style={{ fontSize: 196, lineHeight: 0.82, margin: "8px 0 0 -6px", letterSpacing: "-0.03em" }}>{c.trades.total}</p>
        <p className={D} style={{ fontSize: 54, lineHeight: 1, fontStyle: "italic", margin: "4px 0 0" }}>{c.trades.unit}.</p>
      </div>

      <div style={{ marginTop: "auto" }}>
        <Placard title={`${c.trades.total} marks, one per trade`} detail={`${c.year}. Your year on canvas.`}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", justifyContent: "space-between", marginTop: 14 }}>
            {[
              [c.trades.buys, "buys", true],
              [c.trades.sells, "sells", false],
              [c.trades.tickers, "tickers traded", null],
            ].map(([n, what, filled]) => (
              <p key={String(what)} style={{ ...body, display: "flex", alignItems: "baseline", gap: 7 }}>
                {filled !== null && <i style={{ width: 9, height: 9, borderRadius: 5, alignSelf: "center", background: filled ? C.blue : "transparent", boxShadow: filled ? "none" : `inset 0 0 0 1.5px ${C.ink}` }} />}
                <span className={D} style={{ fontSize: 30, lineHeight: 1 }}>{n}</span>
                <span style={{ color: C.grey, fontSize: 13.5 }}>{what}</span>
              </p>
            ))}
          </div>
        </Placard>
      </div>
    </Wall>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  return (
    <Wall chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <p style={{ ...body, fontSize: 17, marginTop: 2 }}>You traded on</p>
      <p className={D} style={{ fontSize: 76, lineHeight: 0.92, margin: "4px 0 0", letterSpacing: "-0.02em" }}>
        {calendar.tradingDays} <i>days.</i>
      </p>

      <div style={{ display: "flex", justifyContent: "center", marginTop: 22 }}>
        <Frame width={330} height={436} mat={12}>
          <div style={{ position: "absolute", inset: "14px 14px 10px", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px 16px", alignContent: "space-between" }}>
            {calendar.months.map((m) => (
              <div key={m.index}>
                <p style={{ fontSize: 10.5, lineHeight: 1, fontWeight: 600, letterSpacing: "0.04em", margin: 0, color: m.busiest ? C.blue : C.grey, display: "flex", justifyContent: "space-between" }}>
                  <span>{m.long}</span>
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2.5, marginTop: 6 }}>
                  {Array.from({ length: m.lead }, (_, i) => (
                    <span key={`l${i}`} />
                  ))}
                  {m.days.map((n, d) => (
                    <i key={d} style={{ aspectRatio: "1", borderRadius: "50%", background: n ? C.blue : "transparent", boxShadow: n ? "none" : `inset 0 0 0 1px ${C.hair}`, opacity: n ? 0.5 + 0.5 * Math.min(1, n / 3) : 1 }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Frame>
      </div>

      <div style={{ marginTop: "auto" }}>
        <Placard title="Calendar, in blue" detail={`${c.year}. One dot per trade day.`}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 12 }}>
            <p style={body}>
              <span style={{ ...meta, display: "block" }}>Busiest month</span>
              <span className={D} style={{ fontSize: 34, lineHeight: 1.05, color: C.blue, display: "block" }}>{calendar.busiestMonth.name}</span>
              {calendar.busiestMonth.trades} trades
            </p>
            <p style={body}>
              <span style={{ ...meta, display: "block" }}>Busiest day</span>
              <span className={D} style={{ fontSize: 34, lineHeight: 1.05, display: "block" }}>{calendar.busiestDay.label}</span>
              {calendar.busiestDay.trades} trades
            </p>
          </div>
        </Placard>
      </div>
    </Wall>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  const n = Math.max(0, Number(nov5.count) || 0);
  // The piece: a line that falls across the canvas, with one blue mark per trade made on the way down.
  const fall: [number, number][] = [[0, 34], [34, 46], [62, 40], [96, 78], [128, 70], [160, 118], [196, 108], [226, 158], [262, 176]];
  const at = (t: number): [number, number] => {
    const x = 20 + t * 222;
    const i = Math.max(1, fall.findIndex(([px]) => px >= x));
    const [x0, y0] = fall[i - 1];
    const [x1, y1] = fall[i];
    return [x, y0 + ((x - x0) / (x1 - x0)) * (y1 - y0)];
  };
  return (
    <Wall chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <p style={{ ...body, fontSize: 17, marginTop: 2 }}>On {nov5.date}, you made</p>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
        <p className={D} style={{ fontSize: 196, lineHeight: 0.8, margin: "6px 0 0 -4px", color: C.blue }}>{nov5.count}</p>
        <p className={D} style={{ fontSize: 64, lineHeight: 1, fontStyle: "italic", margin: "0 0 2px" }}>{nov5.verb}.</p>
      </div>

      <div style={{ display: "flex", justifyContent: "center", marginTop: 24 }}>
        <Frame width={330} height={236}>
          <svg viewBox="0 0 262 202" width="100%" height="100%" style={{ position: "absolute", inset: 0 }} aria-hidden>
            <line x1="0" y1="34" x2="262" y2="34" stroke={C.hair} strokeWidth="1" strokeDasharray="2 4" />
            <polyline points={fall.map((p) => p.join(",")).join(" ")} fill="none" stroke={C.ink} strokeWidth="1.5" />
            {Array.from({ length: n }, (_, i) => {
              const [x, y] = at(n === 1 ? 0.5 : i / (n - 1));
              return <circle key={i} cx={x} cy={y} r="7" fill={C.blue} />;
            })}
          </svg>
        </Frame>
      </div>

      <div style={{ marginTop: "auto" }}>
        <Placard title={nov5.title} detail={`${nov5.date}, ${c.year}. ${nov5.tickers.join(", ")}.`}>
          <p style={{ ...body, marginTop: 10 }}>{nov5.fact}</p>
          <p style={{ ...body, marginTop: 10, paddingLeft: 12, borderLeft: `2px solid ${C.blue}` }}>
            <span style={{ color: C.grey }}>{nov5.said}</span>
            <br />
            <strong style={{ fontWeight: 600 }}>{nov5.did}</strong>
          </p>
        </Placard>
      </div>
    </Wall>
  );
}

function NamePiece({ words, size }: { words: string[]; size: number }) {
  return (
    <div className={D} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 18px", color: C.blue, fontSize: size, lineHeight: 0.92, letterSpacing: "-0.02em" }}>
      {words.map((w, i) => (
        <span key={i} style={{ fontStyle: i === words.length - 1 ? "italic" : "normal" }}>
          {w}
        </span>
      ))}
    </div>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Wall chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <p style={{ ...body, fontSize: 17, marginTop: 2 }}>Your archetype</p>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
        <Frame width={330} height={318}>
          <NamePiece words={finale.words} size={88} />
        </Frame>
      </div>

      <div style={{ marginTop: 26 }}>
        <Placard title={finale.archetype} detail={`${c.year}. Portrait of a year, from the trades.`}>
          <p style={{ ...body, fontSize: 16.5, marginTop: 12 }}>{finale.roast}</p>
        </Placard>
      </div>

      <div style={{ marginTop: "auto", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", borderTop: `1px solid ${C.hair}`, paddingTop: 12 }}>
        {finale.stats.map((s) => (
          <p key={s.label} style={body}>
            <span style={{ ...meta, display: "block" }}>{s.label}</span>
            <span className={D} style={{ fontSize: 36, lineHeight: 1.1 }}>{s.value}</span>
          </p>
        ))}
      </div>
    </Wall>
  );
}

export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Wall height={693}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <p style={{ ...meta, color: C.ink, fontWeight: 600 }}>{c.app}</p>
        <p style={meta}>My {c.year} archetype</p>
      </div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 18 }}>
        <Frame width={330} height={250}>
          <NamePiece words={card.words} size={72} />
        </Frame>
      </div>

      <div style={{ marginTop: 22 }}>
        <Placard title={card.archetype} detail={`${c.year}. Portrait of a year, from the trades.`}>
          <p style={{ ...body, fontSize: 14.5, marginTop: 10 }}>{card.roast}</p>
        </Placard>
      </div>

      <div style={{ marginTop: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "auto auto auto", justifyContent: "space-between", borderTop: `1px solid ${C.hair}`, paddingTop: 10 }}>
          <p style={body}>
            <span style={{ ...meta, display: "block" }}>Trades</span>
            <span className={D} style={{ fontSize: 32, lineHeight: 1.1 }}>{card.trades}</span>
          </p>
          <p style={body}>
            <span style={{ ...meta, display: "block" }}>Top three</span>
            <span style={{ fontSize: 15, lineHeight: "35px", fontWeight: 600, letterSpacing: "0.03em" }}>{card.tickers.join(" · ")}</span>
          </p>
          <p style={body}>
            <span style={{ ...meta, display: "block" }}>Busiest month</span>
            <span className={D} style={{ fontSize: 32, lineHeight: 1.1, color: C.blue }}>{card.busiestMonth}</span>
          </p>
        </div>
        <p style={{ ...meta, color: C.ink, marginTop: 10, display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: C.grey }}>Make yours</span>
          <span style={{ fontWeight: 600 }}>{card.address}</span>
        </p>
      </div>
    </Wall>
  );
}
