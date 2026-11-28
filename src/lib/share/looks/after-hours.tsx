import type { CSSProperties, ReactNode } from "react";
import type { ShareCardDraft, ShareImageSize } from "@/lib/contracts";
import { APP } from "@/lib/config";
import { pieceDataUrl, type PiecePalette } from "@/lib/piece/svg";
import { appAddress, formatCount, formatMoney } from "../format";
import { AH_FAMILY, afterHoursFonts } from "./after-hours/fonts";
import type { ShareLook } from "./index";

/**
 * After Hours share images: the person's piece hung in a frame drawn in
 * light on a charcoal wall, titled with the archetype, with the roast and the
 * counts on a placard beneath. Cards made before the piece existed draw the
 * archetype inside the frame instead.
 *
 * The renderer takes flex layout, solid colours, borders, text and images
 * only, and every element with more than one child must be a flex container.
 */

const C = { wall: "#1b1b19", panel: "#232321", light: "#ede9e1", muted: "#a19c92", mat: "#57554f", line: "#3a3935" };
const PIECE: PiecePalette = { ink: C.light, soft: "#8c877d", accent: "#c9a45c", rule: C.line };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const serif: CSSProperties = { fontFamily: AH_FAMILY.display, fontWeight: 400 };
const sans: CSSProperties = { fontFamily: AH_FAMILY.sans, fontWeight: 400 };

/** Largest size that keeps the longest word inside `width` and the whole text within `lines` lines. `em` is the face's average glyph width. */
function fit(text: string, { max, min, width, em, lines }: { max: number; min: number; width: number; em: number; lines: number }): number {
  const longest = Math.max(1, ...text.split(" ").map((w) => w.length));
  let size = Math.min(max, width / (longest * em));
  while (size > min && Math.ceil((text.length * em * size) / width) > lines) size -= 2;
  return Math.max(min, Math.round(size));
}

function Text({ style, children }: { style: CSSProperties; children: ReactNode }) {
  return <div style={{ display: "flex", ...style }}>{children}</div>;
}

/** The frame: an outer rule in light, a mat line, and the piece (or the name, for an older card) inside. */
function Frame({ card, size, border, pad, nameSize }: { card: ShareCardDraft; size: number; border: number; pad: number; nameSize: number }) {
  const inner = size - 2 * (border + pad);
  return (
    <div style={{ display: "flex", border: `${border}px solid ${C.light}`, padding: pad, width: size, height: size, flexShrink: 0 }}>
      <div style={{ display: "flex", width: inner, height: inner, border: `2px solid ${C.mat}`, background: C.panel, padding: Math.round(inner * 0.06), alignItems: "flex-end" }}>
        {card.piece ? (
          // eslint-disable-next-line @next/next/no-img-element -- the image renderer takes a plain <img>.
          <img src={pieceDataUrl(card.piece, PIECE)} width={inner - 2 * Math.round(inner * 0.06) - 4} height={inner - 2 * Math.round(inner * 0.06) - 4} alt="" />
        ) : (
          <Text style={{ ...serif, fontStyle: "italic", fontSize: nameSize, lineHeight: 1, color: C.light }}>{card.archetype.name}</Text>
        )}
      </div>
    </div>
  );
}

interface Facts {
  primary: { value: string; label: string } | null;
  busiest: { value: string; label: string } | null;
  tickers: string;
  dollars: { label: string; value: string }[];
}

function facts(card: ShareCardDraft): Facts {
  const primary =
    card.trades != null
      ? { value: formatCount(card.trades), label: card.trades === 1 ? "Trade" : "Trades" }
      : card.positions != null
        ? { value: formatCount(card.positions), label: card.positions === 1 ? "Position" : "Positions" }
        : null;
  const busiest = card.busiestMonth != null ? { value: MONTHS[card.busiestMonth], label: "Busiest month" } : null;
  const dollars: Facts["dollars"] = [];
  if (card.dollars) {
    const { currency, biggestBuy, dividendsTotal } = card.dollars;
    if (biggestBuy) dollars.push({ label: "Biggest buy", value: `${biggestBuy.symbol} ${formatMoney(biggestBuy.amount, currency)}` });
    if (dividendsTotal != null) dollars.push({ label: "Dividends", value: formatMoney(dividendsTotal, currency) });
  }
  return { primary, busiest, tickers: card.tickers.slice(0, 3).join("  "), dollars };
}

function detailLine(card: ShareCardDraft): string {
  const tiles = card.piece ? `${card.piece.tiles.length} tiles, from the ${card.mode === "trades" ? "trades" : "holdings"}` : `From the ${card.mode === "trades" ? "trades" : "holdings"}`;
  return `2026. ${tiles}.`;
}

function Counts({ f, value, label, gap }: { f: Facts; value: number; label: number; gap: number }) {
  const cell = (v: string, l: string, serifValue = true) => (
    <div key={l} style={{ display: "flex", flexDirection: "column" }}>
      <Text style={{ ...(serifValue ? serif : { ...sans, fontWeight: 600, letterSpacing: value * 0.02 }), fontSize: serifValue ? value : value * 0.36, lineHeight: serifValue ? 1 : 2.4, color: C.light }}>{v}</Text>
      <Text style={{ ...sans, fontSize: label, color: C.muted, marginTop: label * 0.3 }}>{l}</Text>
    </div>
  );
  const cells: ReactNode[] = [];
  if (f.primary) cells.push(cell(f.primary.value, f.primary.label));
  if (f.busiest) cells.push(cell(f.busiest.value, f.busiest.label));
  if (f.tickers) cells.push(cell(f.tickers, f.primary?.label === "Trades" || f.primary?.label === "Trade" ? "Top tickers" : "Top holdings", false));
  return <div style={{ display: "flex", gap, alignItems: "flex-end" }}>{cells}</div>;
}

function Dollars({ f, size }: { f: Facts; size: number }) {
  if (f.dollars.length === 0) return null;
  return (
    <div style={{ display: "flex", gap: size * 1.6 }}>
      {f.dollars.map((d) => (
        <div key={d.label} style={{ display: "flex", gap: size * 0.5, alignItems: "baseline" }}>
          <Text style={{ ...sans, fontSize: size * 0.8, color: C.muted }}>{d.label}</Text>
          <Text style={{ ...sans, fontWeight: 600, fontSize: size, color: C.light }}>{d.value}</Text>
        </div>
      ))}
    </div>
  );
}

function Header({ card, size }: { card: ShareCardDraft; size: number }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <Text style={{ ...sans, fontWeight: 600, fontSize: size, color: C.light }}>{APP.name}</Text>
      <Text style={{ ...sans, fontSize: size, color: C.muted }}>{card.coverageLabel ? `My 2026 archetype · ${card.coverageLabel}` : "My 2026 archetype"}</Text>
    </div>
  );
}

function Address({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", gap: size * 0.4 }}>
      <Text style={{ ...sans, fontSize: size, color: C.muted }}>Make yours at</Text>
      <Text style={{ ...sans, fontWeight: 600, fontSize: size, color: C.light }}>{appAddress()}</Text>
    </div>
  );
}

/** Title, catalogue line and the roast, set as a placard. */
function Placard({ card, width, title, roast, small, rule }: { card: ShareCardDraft; width: number; title: number; roast: number; small: number; rule: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", borderTop: `${rule}px solid ${C.light}`, paddingTop: small * 0.9, width }}>
      <Text style={{ ...serif, fontStyle: "italic", fontSize: title, lineHeight: 1.05, color: C.light }}>{card.archetype.name}</Text>
      <Text style={{ ...sans, fontSize: small, color: C.muted, marginTop: small * 0.4 }}>{detailLine(card)}</Text>
      <Text style={{ ...sans, fontSize: roast, lineHeight: 1.42, color: C.light, marginTop: roast * 0.7 }}>{card.roast}</Text>
    </div>
  );
}

function Story({ card }: { card: ShareCardDraft }) {
  const pad = 88;
  const width = 1080 - 2 * pad;
  const f = facts(card);
  const title = fit(card.archetype.name, { max: 112, min: 64, width, em: 0.5, lines: 2 });
  const roast = fit(card.roast, { max: 42, min: 32, width, em: 0.5, lines: 6 });
  return (
    <div style={{ display: "flex", flexDirection: "column", width: 1080, height: 1920, background: C.wall, padding: `${pad}px ${pad}px 80px` }}>
      <Header card={card} size={32} />
      <div style={{ display: "flex", marginTop: 70 }}>
        <Frame card={card} size={760} border={6} pad={30} nameSize={fit(card.archetype.name, { max: 120, min: 64, width: 560, em: 0.5, lines: 3 })} />
      </div>
      <div style={{ display: "flex", marginTop: 56 }}>
        <Placard card={card} width={width} title={title} roast={roast} small={28} rule={3} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 36 }}>
        <Dollars f={f} size={34} />
        <div style={{ display: "flex", borderTop: `2px solid ${C.mat}`, paddingTop: 30 }}>
          <Counts f={f} value={92} label={26} gap={64} />
        </div>
        <Address size={28} />
      </div>
    </div>
  );
}

function Square({ card }: { card: ShareCardDraft }) {
  const pad = 72;
  const frame = 520;
  const col = 1080 - 2 * pad - frame - 56;
  const f = facts(card);
  const title = fit(card.archetype.name, { max: 72, min: 44, width: col, em: 0.5, lines: 3 });
  const roast = fit(card.roast, { max: 30, min: 22, width: col, em: 0.5, lines: 9 });
  return (
    <div style={{ display: "flex", flexDirection: "column", width: 1080, height: 1080, background: C.wall, padding: pad }}>
      <Header card={card} size={26} />
      <div style={{ display: "flex", gap: 56, marginTop: 56 }}>
        <Frame card={card} size={frame} border={5} pad={22} nameSize={fit(card.archetype.name, { max: 80, min: 44, width: 380, em: 0.5, lines: 3 })} />
        <Placard card={card} width={col} title={title} roast={roast} small={22} rule={2} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 24 }}>
        <Dollars f={f} size={26} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: `2px solid ${C.mat}`, paddingTop: 22 }}>
          <Counts f={f} value={64} label={20} gap={56} />
          <Address size={22} />
        </div>
      </div>
    </div>
  );
}

function Og({ card }: { card: ShareCardDraft }) {
  const pad = 50;
  const frame = 530;
  const col = 1200 - 2 * pad - frame - 50;
  const f = facts(card);
  const title = fit(card.archetype.name, { max: 64, min: 40, width: col, em: 0.5, lines: 2 });
  const roast = fit(card.roast, { max: 24, min: 19, width: col, em: 0.5, lines: 6 });
  return (
    <div style={{ display: "flex", width: 1200, height: 630, background: C.wall, padding: pad, gap: 50 }}>
      <Frame card={card} size={frame} border={5} pad={20} nameSize={fit(card.archetype.name, { max: 80, min: 40, width: 400, em: 0.5, lines: 3 })} />
      <div style={{ display: "flex", flexDirection: "column", width: col }}>
        <Header card={card} size={20} />
        <div style={{ display: "flex", marginTop: 30 }}>
          <Placard card={card} width={col} title={title} roast={roast} small={18} rule={2} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 18 }}>
          <Counts f={f} value={48} label={16} gap={40} />
          <Address size={18} />
        </div>
      </div>
    </div>
  );
}

export const afterHoursShare: ShareLook = {
  element: (card: ShareCardDraft, size: ShareImageSize) => (size === "story" ? <Story card={card} /> : size === "square" ? <Square card={card} /> : <Og card={card} />),
  fonts: afterHoursFonts,
};
