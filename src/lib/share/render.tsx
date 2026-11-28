import { ImageResponse } from "next/og";
import { SHARE_LOOKS } from "./looks";
import type { CSSProperties, ReactNode } from "react";
import { ARCHETYPE_NAMES, SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { APP } from "@/lib/config";
import { THEME } from "@/lib/theme";
import { imageFonts, metricsFor, type FontFace } from "./fonts";
import { accentFor, appAddress, formatCount, formatMoney } from "./format";
import { MONTHS_SHORT } from "./project";
import { drawable, fitText, textWidth } from "./text";

const C = THEME.color;

/** Per-shape measurements. Each shape is laid out on its own, never cropped from another. */
const SPEC = {
  story: {
    pad: 88,
    name: { maxWidth: 904, maxLines: 3, maxSize: 176, minSize: 96 },
    roast: { maxWidth: 904, maxLines: 5, maxSize: 52, minSize: 36 },
    stat: { maxWidth: 520, maxSize: 280, minSize: 140 },
    chips: { maxWidth: 904, maxSize: 64 },
    small: 30,
    kicker: 34,
  },
  square: {
    pad: 72,
    name: { maxWidth: 936, maxLines: 2, maxSize: 124, minSize: 68 },
    roast: { maxWidth: 936, maxLines: 3, maxSize: 40, minSize: 28 },
    stat: { maxWidth: 420, maxSize: 168, minSize: 96 },
    chips: { maxWidth: 480, maxSize: 44 },
    small: 26,
    kicker: 28,
  },
  og: {
    pad: 56,
    name: { maxWidth: 680, maxLines: 2, maxSize: 92, minSize: 52 },
    roast: { maxWidth: 680, maxLines: 3, maxSize: 28, minSize: 21 },
    stat: { maxWidth: 340, maxSize: 132, minSize: 72 },
    chips: { maxWidth: 340, maxSize: 30 },
    small: 20,
    kicker: 22,
  },
} as const;

const NAME_LEADING = 0.94;
const NAME_TRACKING = -0.02;
const ROAST_LEADING = 1.28;

export interface Block {
  face: FontFace;
  lines: string[];
  widths: number[];
  fontSize: number;
  maxLines: number;
  maxWidth: number;
}

export interface Layout {
  size: ShareImageSize;
  accent: string;
  name: Block;
  /** Full Port's ticker, drawn on its own line in mono. */
  ticker: Block | null;
  roast: Block;
  stat: { value: string; label: string } | null;
  statSize: number;
  busiest: { value: string; label: string; detail: string } | null;
  chips: { tickers: string[]; fontSize: number; width: number };
  dollars: { label: string; value: string }[];
  stamp: string | null;
  address: string;
}

function block(
  face: FontFace,
  text: string,
  box: { maxWidth: number; maxLines: number; maxSize: number; minSize: number },
  letterSpacing = 0,
): Block {
  const metrics = metricsFor(face);
  const fit = fitText({ text: drawable(text, metrics), metrics, letterSpacing, ...box });
  return {
    face,
    lines: fit.lines,
    widths: fit.lines.map((line) => textWidth(line, metrics, fit.fontSize, letterSpacing)),
    fontSize: fit.fontSize,
    maxLines: box.maxLines,
    maxWidth: box.maxWidth,
  };
}

/** Chip padding and the rank number, in units of the chip's font size. */
const CHIP_PAD_EM = 0.45;
const CHIP_RANK_EM = 0.9;
const CHIP_GAP_EM = 0.4;

function chipsWidth(tickers: string[], fontSize: number): number {
  const mono = metricsFor("mono-bold");
  const text = tickers.reduce((sum, t) => sum + textWidth(t, mono, fontSize), 0);
  const overhead = tickers.length * (2 * CHIP_PAD_EM + CHIP_RANK_EM) + Math.max(0, tickers.length - 1) * CHIP_GAP_EM;
  return text + overhead * fontSize + tickers.length * 6;
}

/** Everything about a card that depends on measuring text, computed before drawing. */
export function layoutFor(card: ShareCardDraft, size: ShareImageSize): Layout {
  const spec = SPEC[size];
  const accent = C[accentFor(card.archetype.id)];
  const isFullPort = card.archetype.id === "full-port" && !!card.archetype.ticker;

  const nameText = (isFullPort ? ARCHETYPE_NAMES["full-port"] : card.archetype.name).toUpperCase();
  const nameBox = { ...spec.name, maxLines: isFullPort ? spec.name.maxLines - 1 : spec.name.maxLines };
  const name = block("display-black", nameText, nameBox, NAME_TRACKING);
  const ticker = isFullPort
    ? block("mono-bold", card.archetype.ticker!, { ...spec.name, maxLines: 1, minSize: spec.name.minSize / 2 })
    : null;
  const roast = block("display-medium", card.roast, spec.roast);

  const since = card.coverageLabel?.toUpperCase() ?? null;
  const stat =
    card.trades != null
      ? { value: formatCount(card.trades), label: `TRADES ${since ?? "IN 2026"}` }
      : card.positions != null
        ? { value: formatCount(card.positions), label: card.positions === 1 ? "POSITION" : "POSITIONS" }
        : null;
  const statSize = stat
    ? Math.min(
        spec.stat.maxSize,
        Math.max(spec.stat.minSize, Math.floor((spec.stat.maxWidth * 0.96) / textWidth(stat.value, metricsFor("display-black"), 1, NAME_TRACKING))),
      )
    : 0;

  const busiest =
    card.busiestMonth != null && card.monthlyTrades
      ? {
          value: MONTHS_SHORT[card.busiestMonth].toUpperCase(),
          label: "BUSIEST MONTH",
          detail: `${formatCount(card.monthlyTrades[card.busiestMonth])} TRADES`,
        }
      : null;

  const tickers = card.tickers.slice(0, 3);
  let chipSize: number = spec.chips.maxSize;
  while (chipSize > 12 && chipsWidth(tickers, chipSize) > spec.chips.maxWidth) chipSize -= 1;

  const dollars: Layout["dollars"] = [];
  if (card.dollars) {
    const { currency, biggestBuy, dividendsTotal } = card.dollars;
    if (biggestBuy) dollars.push({ label: "BIGGEST BUY", value: `${biggestBuy.symbol} ${formatMoney(biggestBuy.amount, currency)}` });
    if (dividendsTotal != null) dollars.push({ label: "DIVIDENDS", value: formatMoney(dividendsTotal, currency) });
  }

  return {
    size,
    accent,
    name,
    ticker,
    roast,
    stat,
    statSize,
    busiest,
    chips: { tickers, fontSize: chipSize, width: chipsWidth(tickers, chipSize) },
    dollars,
    stamp: since,
    address: appAddress(),
  };
}

// ---------------------------------------------------------------------------
// Drawing. The renderer supports flexbox and absolute positioning only, and
// every element with more than one child must be a flex container.

const display = THEME.font.display;
const mono = THEME.font.mono;

/**
 * Words and their trailing punctuation as separate pieces. The renderer kerns
 * a letter into the punctuation after it but sizes the box without kerning,
 * which leaves a wide gap after "ticker," or "day."; splitting avoids the pair.
 */
function tokens(line: string): { text: string; spaceBefore: boolean }[] {
  const out: { text: string; spaceBefore: boolean }[] = [];
  line.split(" ").forEach((word, i) => {
    const match = /^(.*?)([,.;:!?…]+)$/.exec(word);
    if (match && match[1]) {
      out.push({ text: match[1], spaceBefore: i > 0 }, { text: match[2], spaceBefore: false });
    } else {
      out.push({ text: word, spaceBefore: i > 0 });
    }
  });
  return out;
}

function Lines({ block: b, color, leading, tracking = 0 }: { block: Block; color: string; leading: number; tracking?: number }) {
  const face = b.face.startsWith("mono") ? mono : display;
  const weight = b.face.endsWith("black") ? 900 : b.face.endsWith("bold") ? 700 : 500;
  const space = textWidth(" ", metricsFor(b.face), b.fontSize, tracking);
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {b.lines.map((line, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            fontFamily: face,
            fontWeight: weight,
            fontSize: b.fontSize,
            lineHeight: leading,
            letterSpacing: tracking * b.fontSize,
            color,
            whiteSpace: "nowrap",
          }}
        >
          {tokens(line).map((t, j) => (
            <div key={j} style={{ display: "flex", marginLeft: t.spaceBefore ? space : 0 }}>
              {t.text}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Mono({ size, color = C.muted, weight = 500, tracking = 0.06, children, style }: {
  size: number;
  color?: string;
  weight?: 500 | 700;
  tracking?: number;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div style={{ display: "flex", fontFamily: mono, fontWeight: weight, fontSize: size, letterSpacing: tracking * size, color, ...style }}>
      {children}
    </div>
  );
}

function Header({ layout, size }: { layout: Layout; size: number }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <Mono size={size} color={C.paper} weight={700} tracking={0.02}>
        {APP.name}
      </Mono>
      <div style={{ display: "flex", gap: size * 0.4 }}>
        {layout.stamp ? (
          <Mono
            size={size * 0.9}
            weight={700}
            color={C.ink}
            style={{ background: layout.accent, padding: `${size * 0.22}px ${size * 0.5}px`, borderRadius: size * 0.3 }}
          >
            {layout.stamp}
          </Mono>
        ) : null}
        <Mono
          size={size * 0.9}
          weight={700}
          color={layout.accent}
          style={{ border: `${Math.max(2, size * 0.08)}px solid ${layout.accent}`, padding: `${size * 0.14}px ${size * 0.42}px`, borderRadius: size * 0.3 }}
        >
          2026
        </Mono>
      </div>
    </div>
  );
}

function Identity({ layout }: { layout: Layout }) {
  const spec = SPEC[layout.size];
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <Mono size={spec.kicker} weight={700} color={layout.accent} tracking={0.12} style={{ marginBottom: spec.kicker * 0.7 }}>
        MY 2026 ARCHETYPE
      </Mono>
      <Lines block={layout.name} color={C.paper} leading={NAME_LEADING} tracking={NAME_TRACKING} />
      {layout.ticker ? <Lines block={layout.ticker} color={layout.accent} leading={1.05} /> : null}
      <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.9 }}>
        <Lines block={layout.roast} color="rgba(244, 241, 234, 0.84)" leading={ROAST_LEADING} />
      </div>
    </div>
  );
}

function Stat({ valueSize, labelSize, value, label, color }: {
  valueSize: number;
  labelSize: number;
  value: string;
  label: string;
  color: string;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div
        style={{
          display: "flex",
          fontFamily: display,
          fontWeight: 900,
          fontSize: valueSize,
          lineHeight: 0.9,
          letterSpacing: NAME_TRACKING * valueSize,
          color,
        }}
      >
        {value}
      </div>
      <Mono size={labelSize} style={{ marginTop: labelSize * 0.5 }}>
        {label}
      </Mono>
    </div>
  );
}

function Chips({ layout }: { layout: Layout }) {
  const { tickers, fontSize } = layout.chips;
  if (tickers.length === 0) return null;
  return (
    <div style={{ display: "flex", gap: fontSize * CHIP_GAP_EM }}>
      {tickers.map((t, i) => (
        <div
          key={t}
          style={{
            display: "flex",
            alignItems: "center",
            border: `3px solid ${i === 0 ? layout.accent : C.line}`,
            borderRadius: fontSize * 0.3,
            padding: `${fontSize * 0.22}px ${fontSize * CHIP_PAD_EM}px`,
            background: C.ink,
          }}
        >
          {tickers.length > 1 ? (
            <div style={{ display: "flex", width: fontSize * CHIP_RANK_EM, fontFamily: mono, fontWeight: 700, fontSize: fontSize * 0.55, color: layout.accent }}>
              {String(i + 1)}
            </div>
          ) : null}
          <div style={{ display: "flex", fontFamily: mono, fontWeight: 700, fontSize, color: C.paper }}>{t}</div>
        </div>
      ))}
    </div>
  );
}

function Dollars({ layout, size }: { layout: Layout; size: number }) {
  if (layout.dollars.length === 0) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: size * 0.35 }}>
      {layout.dollars.map((d) => (
        <div key={d.label} style={{ display: "flex", gap: size * 0.6, alignItems: "baseline" }}>
          <Mono size={size * 0.8}>{d.label}</Mono>
          <Mono size={size} weight={700} color={C.paper} tracking={0}>
            {d.value}
          </Mono>
        </div>
      ))}
    </div>
  );
}

function Footer({ layout, size }: { layout: Layout; size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.5 }}>
      <Mono size={size} color={C.muted} tracking={0.02}>
        Make yours at
      </Mono>
      <Mono size={size} color={C.paper} weight={700} tracking={0.02}>
        {layout.address}
      </Mono>
    </div>
  );
}

/** The monthly strip: twelve bars behind the content, the busiest in the accent. */
function Strip({ card, layout, box }: { card: ShareCardDraft; layout: Layout; box: { left: number; right: number; bottom: number; height: number } }) {
  const months = card.monthlyTrades!;
  const max = Math.max(1, ...months);
  const gap = layout.size === "og" ? 8 : 14;
  return (
    <div style={{ position: "absolute", display: "flex", alignItems: "flex-end", gap, ...box }}>
      {months.map((n, i) => {
        const isBusiest = i === card.busiestMonth;
        return (
          <div
            key={i}
            style={{
              display: "flex",
              flexGrow: 1,
              flexBasis: 0,
              height: Math.max(6, (n / max) * box.height),
              background: isBusiest ? layout.accent : C.panel,
              opacity: isBusiest ? 0.32 : 1,
              borderRadius: `${gap * 0.6}px ${gap * 0.6}px 0 0`,
            }}
          />
        );
      })}
    </div>
  );
}

/** Holdings mode has no monthly trades; a quiet ticker tape fills the same role. */
function Tape({ card, layout, box }: { card: ShareCardDraft; layout: Layout; box: { bottom: number; height: number; width: number } }) {
  const words = card.tickers.length ? card.tickers : ["2026"];
  const rowSize = layout.size === "og" ? 64 : layout.size === "square" ? 96 : 128;
  const rows = Math.ceil(box.height / (rowSize * 1.05));
  const row = (offset: number) => {
    const out: string[] = [];
    for (let i = 0; i < 24; i++) out.push(words[(i + offset) % words.length]);
    return out.join("  ·  ");
  };
  return (
    <div style={{ position: "absolute", left: 0, bottom: box.bottom, width: box.width, height: box.height, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {Array.from({ length: rows }, (_, r) => (
        <div
          key={r}
          style={{
            display: "flex",
            fontFamily: mono,
            fontWeight: 700,
            fontSize: rowSize,
            lineHeight: 1.05,
            color: C.panel,
            whiteSpace: "nowrap",
            marginLeft: -((r * rowSize * 1.7) % (rowSize * 4)),
          }}
        >
          {row(r)}
        </div>
      ))}
    </div>
  );
}

function Background({ card, layout, width, height }: { card: ShareCardDraft; layout: Layout; width: number; height: number }) {
  const pad = SPEC[layout.size].pad;
  const share = layout.size === "story" ? 0.42 : layout.size === "square" ? 0.4 : 0.42;
  const stripHeight = Math.round(height * share);
  if (card.monthlyTrades) {
    return <Strip card={card} layout={layout} box={{ left: pad, right: pad, bottom: 0, height: stripHeight }} />;
  }
  return <Tape card={card} layout={layout} box={{ bottom: 0, height: stripHeight, width }} />;
}

function Frame({ width, height, pad, children }: { width: number; height: number; pad: number; children: ReactNode }) {
  return (
    <div
      style={{
        width,
        height,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        background: C.ink,
        color: C.paper,
        fontFamily: display,
        padding: pad,
      }}
    >
      {children}
    </div>
  );
}

function Story({ card, layout }: { card: ShareCardDraft; layout: Layout }) {
  const { width, height } = SHARE_IMAGE_DIMENSIONS.story;
  const s = SPEC.story;
  return (
    <Frame width={width} height={height} pad={s.pad}>
      <Background card={card} layout={layout} width={width} height={height} />
      <Header layout={layout} size={s.small} />
      <div style={{ display: "flex", marginTop: 110 }}>
        <Identity layout={layout} />
      </div>
      <div style={{ display: "flex", flexGrow: 1 }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        {layout.stat ? <Stat valueSize={layout.statSize} labelSize={s.small} {...layout.stat} color={layout.accent} /> : <div />}
        {layout.busiest ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div style={{ display: "flex", fontFamily: display, fontWeight: 900, fontSize: 128, lineHeight: 0.9, color: C.paper }}>
              {layout.busiest.value}
            </div>
            <Mono size={s.small * 0.85} style={{ marginTop: s.small * 0.5 }}>
              {layout.busiest.label}
            </Mono>
            <Mono size={s.small * 0.85} color={C.paper} weight={700}>
              {layout.busiest.detail}
            </Mono>
          </div>
        ) : null}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 40, marginTop: 56 }}>
        <Chips layout={layout} />
        <Dollars layout={layout} size={s.small * 1.15} />
      </div>
      <div style={{ display: "flex", marginTop: 64 }}>
        <Footer layout={layout} size={s.small} />
      </div>
    </Frame>
  );
}

function Square({ card, layout }: { card: ShareCardDraft; layout: Layout }) {
  const { width, height } = SHARE_IMAGE_DIMENSIONS.square;
  const s = SPEC.square;
  return (
    <Frame width={width} height={height} pad={s.pad}>
      <Background card={card} layout={layout} width={width} height={height} />
      <Header layout={layout} size={s.small} />
      <div style={{ display: "flex", marginTop: 56 }}>
        <Identity layout={layout} />
      </div>
      <div style={{ display: "flex", flexGrow: 1 }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        {layout.stat ? <Stat valueSize={layout.statSize} labelSize={s.small} {...layout.stat} color={layout.accent} /> : <div />}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 24 }}>
          <Chips layout={layout} />
          {layout.dollars.length ? <Dollars layout={layout} size={s.small} /> : null}
        </div>
      </div>
      <div style={{ display: "flex", marginTop: 40 }}>
        <Footer layout={layout} size={s.small} />
      </div>
    </Frame>
  );
}

function LinkPreview({ card, layout }: { card: ShareCardDraft; layout: Layout }) {
  const { width, height } = SHARE_IMAGE_DIMENSIONS.og;
  const s = SPEC.og;
  return (
    <Frame width={width} height={height} pad={s.pad}>
      <Background card={card} layout={layout} width={width} height={height} />
      <Header layout={layout} size={s.small} />
      <div style={{ display: "flex", flexGrow: 1, justifyContent: "space-between", marginTop: 36 }}>
        <div style={{ display: "flex", width: s.name.maxWidth }}>
          <Identity layout={layout} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", justifyContent: "flex-end", gap: 22, width: s.stat.maxWidth }}>
          {layout.stat ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <Stat valueSize={layout.statSize} labelSize={s.small} {...layout.stat} color={layout.accent} />
            </div>
          ) : null}
          <Chips layout={layout} />
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 24 }}>
        <Footer layout={layout} size={s.small} />
        {layout.dollars.length ? (
          <Mono size={s.small} color={C.paper} weight={700} tracking={0}>
            {layout.dollars.map((d) => `${d.label} ${d.value}`).join("   ·   ")}
          </Mono>
        ) : null}
      </div>
    </Frame>
  );
}

export function shareImageElement(card: ShareCardDraft, size: ShareImageSize) {
  const layout = layoutFor(card, size);
  if (size === "story") return <Story card={card} layout={layout} />;
  if (size === "square") return <Square card={card} layout={layout} />;
  return <LinkPreview card={card} layout={layout} />;
}

/** Draws one card at one size as a PNG response. Takes only the card, so nothing else can reach the pixels. */
export function renderShareImage(
  card: ShareCardDraft,
  size: ShareImageSize,
  init: { headers?: Record<string, string>; status?: number } = {},
): ImageResponse {
  // A look with its own share images draws the card; any other card gets the Trading Floor one.
  const look = card.look ? SHARE_LOOKS[card.look] : undefined;
  return new ImageResponse(look ? look.element(card, size) : shareImageElement(card, size), {
    ...SHARE_IMAGE_DIMENSIONS[size],
    fonts: look ? look.fonts() : imageFonts(),
    headers: init.headers,
    status: init.status,
  });
}
