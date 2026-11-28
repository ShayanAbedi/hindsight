import type { CSSProperties, ReactNode } from "react";
import type { Content } from "./content";
import { display, text } from "./fonts";
import "./v07.css";

/**
 * v07 Block Trade. Flat blocks of tomato, cobalt, mustard and forest on cream,
 * butted edge to edge. Signature: the blocks are sized by the person's own
 * numbers (buys against sells, month against month), so each layout is its chart.
 */
const C = {
  cream: "#F4ECDD",
  ink: "#16110D",
  tomato: "#E2472A",
  cobalt: "#1C3FA8",
  mustard: "#EEB422",
  forest: "#1E4A39",
} as const;

const D = display.className;
const T = text.className;

const big: CSSProperties = { fontWeight: 800, lineHeight: 0.92, letterSpacing: "-0.045em", margin: 0 };
const tag: CSSProperties = { fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", lineHeight: 1.15, margin: 0 };

/** Largest size at which the longest word fits `width`; this face runs about 0.74em a letter. */
const fit = (words: string[], width: number, max: number) => Math.min(max, Math.floor(width / (Math.max(...words.map((w) => w.length)) * 0.74)));

function Block({ bg, color = C.cream, grow, basis, pad = "16px 18px", children, style }: { bg: string; color?: string; grow?: number; basis?: number | string; pad?: string; children?: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ background: bg, color, flexGrow: grow ?? 0, flexShrink: 0, flexBasis: basis ?? (grow ? 0 : "auto"), padding: pad, minWidth: 0, minHeight: 0, position: "relative", ...style }}>
      {children}
    </div>
  );
}

function Stack({ children, height = 844, chrome }: { children: ReactNode; height?: number; chrome?: ReactNode }) {
  return (
    <div className={T} style={{ width: 390, height, background: C.cream, color: C.ink, display: "flex", flexDirection: "column" }}>
      {chrome}
      {children}
    </div>
  );
}

/** Story chrome: an ink strip of square segments and a mustard pause block. */
function Chrome({ at, total }: { at: number; total: number }) {
  return (
    <div style={{ display: "flex", alignItems: "stretch", background: C.ink, flex: "none", height: 34 }}>
      <div style={{ display: "flex", gap: 3, flex: 1, alignItems: "center", padding: "0 12px 0 18px" }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 8, background: i < at ? C.cream : "rgba(244,236,221,0.26)", position: "relative" }}>
            {i === at && <span style={{ position: "absolute", inset: 0, width: "58%", background: C.mustard }} />}
          </span>
        ))}
      </div>
      <span role="img" aria-label="Pause" style={{ width: 44, background: C.mustard, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
        <i style={{ width: 5, height: 13, background: C.ink }} />
        <i style={{ width: 5, height: 13, background: C.ink }} />
      </span>
    </div>
  );
}

export function Landing({ c }: { c: Content }) {
  return (
    <Stack>
      <div style={{ display: "flex", flex: "none" }}>
        <Block bg={C.ink} grow={1} pad="14px 18px">
          <p className={D} style={{ ...big, fontSize: 15, letterSpacing: "-0.02em" }}>{c.app}</p>
        </Block>
        <Block bg={C.mustard} color={C.ink} pad="14px 18px">
          <p className={D} style={{ ...big, fontSize: 15, letterSpacing: "-0.02em" }}>{c.year}</p>
        </Block>
      </div>
      <div style={{ display: "flex", flexGrow: 1, minHeight: 0 }}>
        <Block bg={C.cobalt} grow={1} pad="30px 18px 22px" style={{ display: "flex", flexDirection: "column" }}>
          <h1 className={D} style={{ ...big, fontSize: 60 }}>
            Your
            <br />
            {c.year},
            <br />
            as a
            <br />
            story.
          </h1>
          <p style={{ fontSize: 18.5, lineHeight: 1.32, fontWeight: 500, margin: "auto 0 0" }}>{c.landing.support}</p>
        </Block>
        <div style={{ display: "flex", flexDirection: "column", flex: "none", width: 78 }}>
          {c.calendar.months.map((m, i) => (
            <Block key={m.index} bg={[C.tomato, C.mustard, C.forest][i % 3]} grow={Math.max(1, m.trades)} pad="0" />
          ))}
        </div>
      </div>
      <Block bg={C.cream} color={C.ink} pad="18px 18px 20px">
        <div className={D} style={{ ...big, background: C.tomato, color: C.ink, padding: "22px 16px", fontSize: 17, letterSpacing: "-0.02em", lineHeight: 1, display: "flex", justifyContent: "space-between", whiteSpace: "nowrap" }}>
          <span>{c.landing.cta}</span>
          <span aria-hidden>→</span>
        </div>
        <p style={{ fontSize: 14, lineHeight: 1.4, fontWeight: 500, margin: "13px 0 0" }}>{c.landing.trust}</p>
      </Block>
    </Stack>
  );
}

export function TradeCount({ c }: { c: Content }) {
  const { raw } = c.trades;
  return (
    <Stack chrome={<Chrome at={c.story.tradeCount} total={c.story.total} />}>
      <Block bg={C.cream} color={C.ink} pad="20px 18px 18px">
        <p style={tag}>Trades · your {c.year}</p>
        <p className={D} style={{ ...big, fontSize: 30, marginTop: 22 }}>You made</p>
        <p className={D} style={{ ...big, fontSize: 156, lineHeight: 0.86, marginTop: 6, marginLeft: -7 }}>{c.trades.total}</p>
        <p className={D} style={{ ...big, fontSize: 54, marginTop: 6 }}>{c.trades.unit}.</p>
      </Block>
      <div style={{ display: "flex", flexGrow: 1, minHeight: 0 }}>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0 }}>
          <Block bg={C.cobalt} grow={raw.buys} pad="16px 18px" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <p style={tag}>Buys · {c.trades.buyPct}%</p>
            <p className={D} style={{ ...big, fontSize: 108 }}>{c.trades.buys}</p>
          </Block>
          <Block bg={C.tomato} color={C.ink} grow={raw.sells} pad="14px 18px" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <p style={tag}>Sells · {100 - c.trades.buyPct}%</p>
            <p className={D} style={{ ...big, fontSize: 72 }}>{c.trades.sells}</p>
          </Block>
        </div>
        <Block bg={C.mustard} color={C.ink} basis={104} pad="16px 12px" style={{ display: "flex", flexDirection: "column" }}>
          <p style={tag}>Tickers traded</p>
          <p className={D} style={{ ...big, fontSize: 54, marginTop: 10 }}>{c.trades.tickers}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: "auto" }}>
            {Array.from({ length: raw.tickers }, (_, i) => (
              <i key={i} style={{ height: 9, background: C.ink }} />
            ))}
          </div>
        </Block>
      </div>
    </Stack>
  );
}

export function YearPicture({ c }: { c: Content }) {
  const { calendar } = c;
  return (
    <Stack chrome={<Chrome at={c.story.yearPicture} total={c.story.total} />}>
      <Block bg={C.cream} color={C.ink} pad="18px 18px 16px">
        <p style={tag}>Trade days · your {c.year}</p>
        <h2 className={D} style={{ ...big, fontSize: 31, lineHeight: 1.05, marginTop: 14 }}>
          You traded on <span style={{ background: C.mustard, padding: "0 6px" }}>{calendar.tradingDays}</span> days.
        </h2>
      </Block>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", flex: "none" }}>
        {calendar.months.map((m) => (
          <div key={m.index} style={{ background: m.busiest ? C.tomato : (m.index + Math.floor(m.index / 4)) % 2 ? C.cobalt : C.forest, color: m.busiest ? C.ink : C.cream, padding: "9px 9px 11px" }}>
            <p style={{ ...tag, fontSize: 10.5, display: "flex", justifyContent: "space-between" }}>
              <span>{m.short}</span>
              <span>{m.trades}</span>
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginTop: 7 }}>
              {Array.from({ length: m.lead }, (_, i) => (
                <span key={`l${i}`} />
              ))}
              {m.days.map((n, d) => (
                <i key={d} style={{ aspectRatio: "0.82", background: n ? (m.busiest ? C.ink : C.cream) : m.busiest ? "rgba(22,17,13,0.2)" : "rgba(244,236,221,0.2)" }} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", flexGrow: 1, minHeight: 0, background: C.cream, padding: "10px 0 0" }}>
        {calendar.months.map((m) => (
          <div key={m.index} className="v07-rise" style={{ flex: 1, height: `${Math.max(3, (m.trades / calendar.maxPerMonth) * 100)}%`, background: m.busiest ? C.tomato : C.ink, animationDelay: `${m.index * 40}ms` }} />
        ))}
      </div>
      <div style={{ display: "flex", flex: "none" }}>
        <Block bg={C.tomato} color={C.ink} grow={1.15} pad="14px 18px 16px">
          <p style={tag}>Busiest month</p>
          <p className={D} style={{ ...big, fontSize: 32, marginTop: 9 }}>{calendar.busiestMonth.name}</p>
          <p style={{ fontSize: 15, fontWeight: 600, margin: "7px 0 0" }}>{calendar.busiestMonth.trades} trades</p>
        </Block>
        <Block bg={C.mustard} color={C.ink} grow={1} pad="14px 18px 16px">
          <p style={tag}>Busiest day</p>
          <p className={D} style={{ ...big, fontSize: 32, marginTop: 9 }}>{calendar.busiestDay.label}</p>
          <p style={{ fontSize: 15, fontWeight: 600, margin: "7px 0 0" }}>{calendar.busiestDay.trades} trades</p>
        </Block>
      </div>
    </Stack>
  );
}

export function Nov5({ c }: { c: Content }) {
  const { nov5 } = c;
  const fills = [C.cobalt, C.forest, C.mustard];
  return (
    <Stack chrome={<Chrome at={c.story.nov5} total={c.story.total} />}>
      <Block bg={C.tomato} color={C.ink} grow={1} pad="20px 18px 16px" style={{ display: "flex", flexDirection: "column" }}>
        <p style={tag}>
          {nov5.date} · {nov5.title}
        </p>
        <p className={D} style={{ ...big, fontSize: 27, marginTop: 22 }}>On {nov5.date}, you made</p>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 12, marginTop: "auto" }}>
          <p className={D} style={{ ...big, fontSize: 214, lineHeight: 0.8, marginLeft: -6 }}>{nov5.count}</p>
          <p className={D} style={{ ...big, fontSize: 50, paddingBottom: 2 }}>{nov5.verb}.</p>
        </div>
      </Block>
      <div style={{ display: "flex", flex: "none" }}>
        {nov5.tickers.map((t, i) => (
          <Block key={t} bg={fills[i % 3]} color={fills[i % 3] === C.mustard ? C.ink : C.cream} grow={1} pad="20px 0 18px" style={{ textAlign: "center" }}>
            <p className={D} style={{ ...big, fontSize: 23, letterSpacing: "-0.02em" }}>{t}</p>
          </Block>
        ))}
      </div>
      <Block bg={C.cream} color={C.ink} pad="18px 18px 20px">
        <p style={{ fontSize: 18.5, lineHeight: 1.32, fontWeight: 600, margin: 0 }}>{nov5.fact}</p>
      </Block>
      <Block bg={C.ink} pad="18px 18px 22px">
        <p style={{ ...tag, color: C.mustard }}>From your quiz</p>
        <p style={{ fontSize: 17, lineHeight: 1.3, fontWeight: 500, margin: "10px 0 0" }}>{nov5.said}</p>
        <p className={D} style={{ ...big, fontSize: 25, lineHeight: 1.05, marginTop: 6, letterSpacing: "-0.03em" }}>{nov5.did}</p>
      </Block>
    </Stack>
  );
}

function StatRow({ stats, size }: { stats: { label: string; value: string }[]; size: number }) {
  const fills = [C.tomato, C.mustard, C.forest];
  return (
    <div style={{ display: "flex", flex: "none" }}>
      {stats.map((s, i) => (
        <Block key={s.label} bg={fills[i % 3]} color={fills[i % 3] === C.forest ? C.cream : C.ink} grow={i === 1 ? 1.25 : 1} pad="14px 12px 16px">
          <p style={{ ...tag, fontSize: 10.5 }}>{s.label}</p>
          <p className={D} style={{ ...big, fontSize: size, marginTop: 10 }}>{s.value}</p>
        </Block>
      ))}
    </div>
  );
}

export function Finale({ c }: { c: Content }) {
  const { finale } = c;
  return (
    <Stack chrome={<Chrome at={c.story.finale} total={c.story.total} />}>
      <Block bg={C.cobalt} grow={1} pad="20px 18px 24px" style={{ display: "flex", flexDirection: "column" }}>
        <p style={tag}>Your archetype · your {c.year}</p>
        <h2 className={D} style={{ ...big, fontSize: fit(finale.words, 350, 92), marginTop: "auto" }}>
          {finale.words.map((w, i) => (
            <span key={i} style={{ display: "block", color: i === finale.words.length - 1 ? C.mustard : C.cream }}>
              {w}
            </span>
          ))}
        </h2>
      </Block>
      <Block bg={C.cream} color={C.ink} pad="20px 18px 22px">
        <p style={{ fontSize: 19, lineHeight: 1.33, fontWeight: 500, margin: 0 }}>{finale.roast}</p>
      </Block>
      <StatRow stats={finale.stats} size={31} />
    </Stack>
  );
}

export function ShareCard({ c }: { c: Content }) {
  const { card } = c;
  return (
    <Stack height={693}>
      <div style={{ display: "flex", flex: "none" }}>
        <Block bg={C.ink} grow={1} pad="12px 18px">
          <p className={D} style={{ ...big, fontSize: 14, letterSpacing: "-0.02em" }}>{c.app}</p>
        </Block>
        <Block bg={C.mustard} color={C.ink} pad="12px 18px">
          <p className={D} style={{ ...big, fontSize: 14, letterSpacing: "-0.02em" }}>My {c.year}</p>
        </Block>
      </div>
      <Block bg={C.cobalt} grow={1} pad="18px 18px 20px" style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <h2 className={D} style={{ ...big, fontSize: fit(card.words, 350, 80) }}>
          {card.words.map((w, i) => (
            <span key={i} style={{ display: "block", color: i === card.words.length - 1 ? C.mustard : C.cream }}>
              {w}
            </span>
          ))}
        </h2>
      </Block>
      <Block bg={C.cream} color={C.ink} pad="16px 18px 16px">
        <p style={{ fontSize: 15.5, lineHeight: 1.33, fontWeight: 500, margin: 0 }}>{card.roast}</p>
      </Block>
      <div style={{ display: "flex", flex: "none" }}>
        <Block bg={C.tomato} color={C.ink} grow={0.8} pad="12px 12px 14px">
          <p style={{ ...tag, fontSize: 10.5 }}>Trades</p>
          <p className={D} style={{ ...big, fontSize: 34, marginTop: 8 }}>{card.trades}</p>
        </Block>
        <Block bg={C.forest} grow={1.2} pad="12px 12px 14px">
          <p style={{ ...tag, fontSize: 10.5 }}>Busiest month</p>
          <p className={D} style={{ ...big, fontSize: 28, lineHeight: "31px", marginTop: 8 }}>{card.busiestMonth}</p>
        </Block>
      </div>
      <div style={{ display: "flex", flex: "none" }}>
        {card.tickers.map((t, i) => (
          <Block key={t} bg={C.mustard} color={C.ink} grow={1} pad="12px 12px 12px" style={{ borderLeft: i ? `2px solid ${C.ink}` : "none" }}>
            <p className={D} style={{ ...big, fontSize: 18, letterSpacing: "-0.02em" }}>
              <span style={{ fontWeight: 500, marginRight: 6 }}>{i + 1}</span>
              {t}
            </p>
          </Block>
        ))}
      </div>
      <Block bg={C.ink} pad="11px 18px 12px">
        <p style={{ ...tag, display: "flex", justifyContent: "space-between" }}>
          <span>Make yours</span>
          <span style={{ textTransform: "none", letterSpacing: "0.03em", fontSize: 13, color: C.mustard }}>{card.address}</span>
        </p>
      </Block>
    </Stack>
  );
}
