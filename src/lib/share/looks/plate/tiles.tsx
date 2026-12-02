import type { ReactNode } from "react";
import { SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { cardFacts, type CardFacts } from "./facts";
import { Footer, Frame, Header, Lines, MONO, Mono, SERIF, ScoreRows, grow } from "./kit";
import { NAME_LEADING, NAME_TRACKING, PLATE_SPEC, STANDING_LEADING, block, type TextBlock, type TextBox } from "./layout";
import type { Palette } from "./palettes";

/**
 * Index: the year as a sheet of tiles. Four small tiles (the count, the top
 * ticker, trader age, the best score), one wide tile for the rank or the
 * recap number, and the six scores as bars.
 */

interface TilesSpec {
  name: TextBox;
  /** One small tile. */
  tile: { width: number; height: number; pad: number };
  gap: number;
  figure: number;
  ticker: number;
  /** The wide tile's sentence, and that tile's height. */
  standing: TextBox;
  wideHeight: number;
  /** Width of the tile that holds the six bars. */
  barsWidth: number;
}

const SPEC: Record<ShareImageSize, TilesSpec> = {
  story: { name: { maxWidth: 920, maxLines: 2, maxSize: 176, minSize: 72 }, tile: { width: 452, height: 232, pad: 28 }, gap: 16, figure: 118, ticker: 66, standing: { maxWidth: 860, maxLines: 2, maxSize: 50, minSize: 30 }, wideHeight: 156, barsWidth: 920 },
  square: { name: { maxWidth: 464, maxLines: 3, maxSize: 124, minSize: 48 }, tile: { width: 226, height: 150, pad: 18 }, gap: 12, figure: 70, ticker: 40, standing: { maxWidth: 436, maxLines: 2, maxSize: 31, minSize: 20 }, wideHeight: 124, barsWidth: 476 },
  og: { name: { maxWidth: 596, maxLines: 2, maxSize: 76, minSize: 36 }, tile: { width: 292, height: 150, pad: 18 }, gap: 12, figure: 70, ticker: 40, standing: { maxWidth: 452, maxLines: 2, maxSize: 27, minSize: 18 }, wideHeight: 98, barsWidth: 496 },
};

export interface SmallTile {
  label: string;
  value: string;
  /** Set in the mono: a ticker. */
  mono?: boolean;
  /** A word under the figure. */
  sub?: string;
  /** Drawn on the accent: the best score. */
  accent?: boolean;
}

export interface TilesLayout {
  size: ShareImageSize;
  facts: CardFacts;
  name: TextBlock;
  tiles: SmallTile[];
  /** The wide tile: where the card stands, or its recap number. Null when it has neither. */
  wide: { label: string; text?: TextBlock; value?: string } | null;
}

export function tilesLayout(card: ShareCardDraft, size: ShareImageSize): TilesLayout {
  const facts = cardFacts(card);
  const spec = SPEC[size];
  const tiles: SmallTile[] = [];
  if (facts.count) tiles.push(facts.count);
  if (facts.tickers) tiles.push({ label: facts.holder ? (facts.tickers.symbols.length === 1 ? "Holding" : "Top holding") : "Top ticker", value: facts.tickers.symbols[0], mono: true });
  if (facts.traderAge) tiles.push({ label: "Trader age", value: facts.traderAge });
  if (facts.best) tiles.push({ label: "Best score", value: String(facts.best.score), sub: facts.best.name, accent: true });
  if (facts.busiest) tiles.push({ label: "Busiest month", value: facts.busiest });
  const wide = facts.standing
    ? { label: "Where I stand", text: block("serif", facts.standing, spec.standing, NAME_TRACKING) }
    : facts.number
      ? { label: "Recap number", value: facts.number }
      : null;
  return { size, facts, name: block("serif", facts.name, spec.name, NAME_TRACKING), tiles: tiles.slice(0, 4), wide };
}

function Box({ c, width, height, pad, accent = false, children }: { c: Palette; width: number; height: number; pad: number; accent?: boolean; children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width, height, flexShrink: 0, padding: pad, border: `2px solid ${c.ink}`, background: accent ? c.mark : c.sheet }}>
      {children}
    </div>
  );
}

function Small({ c, tile, spec, label }: { c: Palette; tile: SmallTile; spec: TilesSpec; label: number }) {
  const fg = tile.accent ? c.onMark : c.ink;
  return (
    <Box c={c} width={spec.tile.width} height={spec.tile.height} pad={spec.tile.pad} accent={tile.accent}>
      <Mono size={label} color={tile.accent ? c.onMark : c.grey}>
        {tile.label.toUpperCase()}
      </Mono>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        {tile.mono ? (
          <div style={{ display: "flex", fontFamily: MONO, fontWeight: 500, fontSize: spec.ticker, lineHeight: 1, letterSpacing: -0.02 * spec.ticker, color: fg }}>{tile.value}</div>
        ) : (
          <div style={{ display: "flex", fontFamily: SERIF, fontSize: spec.figure, lineHeight: 0.86, letterSpacing: NAME_TRACKING * spec.figure, color: fg }}>{tile.value}</div>
        )}
        {tile.sub ? (
          <Mono size={label} color={fg} weight={500}>
            {tile.sub.toUpperCase()}
          </Mono>
        ) : null}
      </div>
    </Box>
  );
}

function SmallGrid({ c, layout }: { c: Palette; layout: TilesLayout }) {
  const spec = SPEC[layout.size];
  const label = PLATE_SPEC[layout.size].label;
  const rows = [layout.tiles.slice(0, 2), layout.tiles.slice(2, 4)].filter((r) => r.length > 0);
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {rows.map((row, i) => (
        <div key={i} style={{ display: "flex", marginTop: i === 0 ? 0 : spec.gap }}>
          {row.map((tile, j) => (
            <div key={tile.label} style={{ display: "flex", marginLeft: j === 0 ? 0 : spec.gap }}>
              <Small c={c} tile={tile} spec={spec} label={label} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Wide({ c, layout, width }: { c: Palette; layout: TilesLayout; width: number }) {
  const spec = SPEC[layout.size];
  const label = PLATE_SPEC[layout.size].label;
  if (!layout.wide) return null;
  return (
    <Box c={c} width={width} height={spec.wideHeight} pad={spec.tile.pad}>
      <Mono size={label} color={c.grey}>
        {layout.wide.label.toUpperCase()}
      </Mono>
      {layout.wide.text ? (
        <Lines block={layout.wide.text} family={SERIF} leading={STANDING_LEADING} tracking={NAME_TRACKING} color={c.ink} />
      ) : (
        <div style={{ display: "flex", fontFamily: SERIF, fontSize: spec.standing.maxSize * 1.25, lineHeight: 1, letterSpacing: NAME_TRACKING * spec.standing.maxSize, color: c.ink }}>{layout.wide.value ?? ""}</div>
      )}
    </Box>
  );
}

function Bars({ c, layout, height }: { c: Palette; layout: TilesLayout; height: number }) {
  const spec = SPEC[layout.size];
  const label = PLATE_SPEC[layout.size].label;
  const pad = spec.tile.pad;
  const head = Math.round(label * 2.2);
  const row = Math.floor((height - pad * 2 - head - 4) / 6);
  return (
    <div style={{ display: "flex", flexDirection: "column", width: spec.barsWidth, height, flexShrink: 0, padding: pad, border: `2px solid ${c.ink}`, background: c.sheet }}>
      <div style={{ display: "flex", justifyContent: "space-between", height: head }}>
        <Mono size={label} color={c.grey}>
          THE SIX SCORES
        </Mono>
        <Mono size={label} color={c.grey}>
          0 TO 99
        </Mono>
      </div>
      <ScoreRows c={c} lines={layout.facts.lines} marked={layout.facts.marked} width={spec.barsWidth - pad * 2 - 4} row={row} label={label} />
    </div>
  );
}

export function tilesElement(card: ShareCardDraft, size: ShareImageSize, c: Palette) {
  const layout = tilesLayout(card, size);
  const spec = SPEC[size];
  const plate = PLATE_SPEC[size];
  const { facts } = layout;
  const hasBars = facts.lines.length > 0;
  const name = <Lines block={layout.name} family={SERIF} leading={NAME_LEADING} tracking={NAME_TRACKING} color={c.ink} />;

  if (size === "story") {
    return (
      <Frame c={c} size={size}>
        <Header c={c} size={size} right={facts.header} />
        <div style={{ display: "flex", marginTop: 52 }}>{name}</div>
        <div style={grow} />
        <SmallGrid c={c} layout={layout} />
        {layout.wide ? (
          <div style={{ display: "flex", marginTop: spec.gap }}>
            <Wide c={c} layout={layout} width={920} />
          </div>
        ) : null}
        {hasBars ? (
          <div style={{ display: "flex", marginTop: spec.gap }}>
            <Bars c={c} layout={layout} height={470} />
          </div>
        ) : null}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 44 }}>
          <Footer c={c} size={size} address={facts.address} />
        </div>
      </Frame>
    );
  }

  // Square and link preview: the name over the small tiles at the left, the bars and the wide tile at the right.
  const og = size === "og";
  const { height } = SHARE_IMAGE_DIMENSIONS[size];
  const body = og ? height - plate.pad * 2 - 66 : height - plate.pad * 2 - 142;
  const barsHeight = body - (layout.wide ? spec.wideHeight + spec.gap : 0);
  return (
    <Frame c={c} size={size}>
      <Header c={c} size={size} right={og ? `${facts.header} · ${facts.address}` : facts.header} />
      <div style={{ display: "flex", justifyContent: "space-between", height: body, marginTop: og ? 20 : 26 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: spec.tile.width * 2 + spec.gap }}>
          {name}
          <SmallGrid c={c} layout={layout} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", width: spec.barsWidth }}>
          {hasBars ? <Bars c={c} layout={layout} height={barsHeight} /> : null}
          {layout.wide ? (
            <div style={{ display: "flex", marginTop: hasBars ? spec.gap : 0 }}>
              <Wide c={c} layout={layout} width={spec.barsWidth} />
            </div>
          ) : null}
        </div>
      </div>
      {og ? null : (
        <div style={{ display: "flex", flexDirection: "column", marginTop: 26 }}>
          <Footer c={c} size={size} address={facts.address} />
        </div>
      )}
    </Frame>
  );
}
