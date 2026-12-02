import type { CSSProperties, ReactElement } from "react";
import { DEFAULT_SHARE_DESIGN, DEFAULT_SHARE_PALETTE, SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareDesign, type ShareImageSize } from "@/lib/contracts";
import type { ShareLook } from "./index";
import { plateFonts } from "./plate/fonts";
import { Footer, Frame, Header, Lines, MONO, Mono, SANS, SERIF, grow } from "./plate/kit";
import { CARD_HEAD, NAME_LEADING, NAME_TRACKING, PLATE_SPEC, ROAST_LEADING, STANDING_LEADING, cardColumns, cardHeight, plateLayout, type PlateLayout, type PlateStat } from "./plate/layout";
import { PALETTES, type Palette } from "./plate/palettes";
import { posterElement } from "./plate/poster";
import { slipElement } from "./plate/slip";
import { tilesElement } from "./plate/tiles";

/**
 * The Plate Index share images. Four designs, each drawn in any of the
 * palettes (`./plate/palettes`). This file holds the first, Plate: the
 * finished Trader Card on the six-column hairline grid, titled with the
 * archetype like a catalogue entry. The others are Poster, Index and Slip.
 * None of them draws a dollar amount.
 */

/** The Trader Card: a header, then six ruled lines of name, bar and score. */
function TraderCard({ c, layout }: { c: Palette; layout: PlateLayout }) {
  const spec = PLATE_SPEC[layout.size];
  const card = layout.card!;
  const { width, row, notes } = spec.card;
  // The renderer sizes a percentage against the wrong box inside a growing flex child, so every column is measured in px.
  const { padX, name: nameWidth, score: scoreWidth, track: trackWidth } = cardColumns(layout.size);
  const scoreSize = Math.round(row * (notes ? 0.56 : 0.72));
  const barHeight = Math.round(row * 0.2);
  return (
    <div style={{ display: "flex", flexDirection: "column", width, border: `${spec.rule}px solid ${c.ink}`, background: c.sheet, flexShrink: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: Math.round(spec.label * CARD_HEAD), padding: `0 ${padX}px`, borderBottom: `${spec.rule}px solid ${c.ink}` }}>
        <Mono size={spec.label} color={c.ink}>
          TRADER CARD
        </Mono>
        <Mono size={spec.label} color={c.grey}>{card.number ? `${card.number.toUpperCase()} · 2026` : "2026"}</Mono>
      </div>
      {card.lines.map((line, i) => (
        <div key={line.id} style={{ display: "flex", alignItems: "center", height: row, padding: `0 ${padX}px`, borderTop: `${i === 0 ? 0 : 1}px solid ${c.hair}` }}>
          <div style={{ display: "flex", flexDirection: "column", width: nameWidth, flexShrink: 0 }}>
            <Mono size={spec.label} color={c.ink}>
              {line.name.toUpperCase()}
            </Mono>
            {line.noteText ? (
              <div style={{ display: "flex", fontFamily: SANS, fontSize: line.noteText.fontSize, lineHeight: 1.25, color: c.grey, marginTop: spec.label * 0.3, whiteSpace: "nowrap" }}>{line.noteText.lines[0] ?? ""}</div>
            ) : null}
          </div>
          <div style={{ display: "flex", width: trackWidth, height: barHeight, flexShrink: 0, border: `1px solid ${c.hair}`, background: c.ground }}>
            <div style={{ display: "flex", width: Math.round(((trackWidth - 2) * line.score) / 100), height: barHeight - 2, background: line.id === card.marked ? c.mark : c.bar }} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", width: scoreWidth, flexShrink: 0, fontFamily: SERIF, fontSize: scoreSize, lineHeight: 1, letterSpacing: NAME_TRACKING * scoreSize }}>{String(line.score)}</div>
        </div>
      ))}
    </div>
  );
}

function FactValue({ c, stat, layout }: { c: Palette; stat: PlateStat; layout: PlateLayout }) {
  const spec = PLATE_SPEC[layout.size];
  if (stat.text) return <Lines block={stat.text} family={SERIF} leading={STANDING_LEADING} tracking={NAME_TRACKING} color={c.ink} />;
  if (stat.tickers) {
    return (
      <div style={{ display: "flex", flexDirection: "column" }}>
        {stat.tickers.map((t) => (
          <div key={t} style={{ display: "flex", fontFamily: MONO, fontWeight: 500, fontSize: spec.ticker, lineHeight: 1.22, letterSpacing: 0.02 * spec.ticker }}>
            {t}
          </div>
        ))}
      </div>
    );
  }
  return <div style={{ display: "flex", fontFamily: SERIF, fontSize: spec.figure, lineHeight: 1, letterSpacing: NAME_TRACKING * spec.figure }}>{stat.value ?? ""}</div>;
}

/** Trader age, the top tickers and the rank or recap number, as columns under one ink rule. */
function Facts({ c, layout, widths }: { c: Palette; layout: PlateLayout; widths?: number[] }) {
  const spec = PLATE_SPEC[layout.size];
  if (layout.facts.length === 0) return null;
  return (
    <div style={{ display: "flex", borderTop: `${spec.rule}px solid ${c.ink}`, paddingTop: spec.label * 0.7, background: c.ground }}>
      {layout.facts.map((stat, i) => (
        <div key={stat.label} style={widths?.[i] ? { display: "flex", flexDirection: "column", width: widths[i], flexShrink: 0 } : { display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0 }}>
          <Mono size={spec.label} color={c.grey}>{stat.label.toUpperCase()}</Mono>
          <div style={{ display: "flex", marginTop: spec.label * 0.45 }}>
            <FactValue c={c} stat={stat} layout={layout} />
          </div>
        </div>
      ))}
    </div>
  );
}


function Name({ c, layout }: { c: Palette; layout: PlateLayout }) {
  return <Lines block={layout.name} family={SERIF} leading={NAME_LEADING} tracking={NAME_TRACKING} color={c.ink} />;
}

function Roast({ c, layout }: { c: Palette; layout: PlateLayout }) {
  return <Lines block={layout.roast} family={SANS} leading={ROAST_LEADING} color={c.ink} />;
}

/** Column widths for the facts, by what each holds: a figure, a stack of tickers, a sentence. */
function factWidths(layout: PlateLayout, total: number): number[] {
  const spec = PLATE_SPEC[layout.size];
  const fixed = layout.facts.map((f) => (f.text ? 0 : f.tickers ? spec.ticker * 5.2 : Math.max(spec.figure * 2.3, spec.label * 9)));
  const used = fixed.reduce((sum, w) => sum + w, 0);
  const flexible = fixed.filter((w) => w === 0).length;
  return fixed.map((w) => Math.round(w === 0 ? (total - used) / flexible : flexible === 0 ? (w / used) * total : w));
}

function Story({ c, layout }: { c: Palette; layout: PlateLayout }) {
  const spec = PLATE_SPEC.story;
  const inner = SHARE_IMAGE_DIMENSIONS.story.width - spec.pad * 2;
  return (
    <Frame c={c} size="story">
      <Header c={c} size={layout.size} right={layout.header} />
      <div style={{ display: "flex", marginTop: layout.card ? 64 : 150 }}>
        <Name c={c} layout={layout} />
      </div>
      <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.8 }}>
        <Roast c={c} layout={layout} />
      </div>
      <div style={grow} />
      {layout.card ? <TraderCard c={c} layout={layout} /> : null}
      <div style={{ display: "flex", flexDirection: "column", marginTop: 44, marginBottom: 44 }}>
        <Facts c={c} layout={layout} widths={layout.card ? factWidths(layout, inner) : undefined} />
      </div>
      <Footer c={c} size={layout.size} address={layout.address} />
    </Frame>
  );
}

function Square({ c, layout }: { c: Palette; layout: PlateLayout }) {
  const spec = PLATE_SPEC.square;
  const inner = SHARE_IMAGE_DIMENSIONS.square.width - spec.pad * 2;
  return (
    <Frame c={c} size="square">
      <Header c={c} size={layout.size} right={layout.header} />
      {layout.card ? (
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 34 }}>
          <div style={{ display: "flex", flexDirection: "column", width: spec.name.maxWidth }}>
            <Name c={c} layout={layout} />
            <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.8 }}>
              <Roast c={c} layout={layout} />
            </div>
          </div>
          <TraderCard c={c} layout={layout} />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", marginTop: 70 }}>
          <Name c={c} layout={layout} />
          <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.9 }}>
            <Roast c={c} layout={layout} />
          </div>
        </div>
      )}
      <div style={grow} />
      <Facts c={c} layout={layout} widths={layout.card ? factWidths(layout, inner) : undefined} />
      <div style={{ display: "flex", flexDirection: "column", marginTop: 26 }}>
        <Footer c={c} size={layout.size} address={layout.address} />
      </div>
    </Frame>
  );
}

function LinkPreview({ c, layout }: { c: Palette; layout: PlateLayout }) {
  const spec = PLATE_SPEC.og;
  // One real column element: the renderer lays a fragment's children out as a row.
  const words = (style: CSSProperties) => (
    <div style={{ display: "flex", flexDirection: "column", ...style }}>
      <Name c={c} layout={layout} />
      <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.7 }}>
        <Roast c={c} layout={layout} />
      </div>
      <div style={grow} />
      <Facts c={c} layout={layout} widths={layout.card ? factWidths(layout, spec.name.maxWidth) : undefined} />
    </div>
  );
  return (
    <Frame c={c} size="og">
      {/* No room for a footer at this shape: the address rides in the header. */}
      <Header c={c} size="og" right={`${layout.header} · ${layout.address}`} />
      {layout.card ? (
        <div style={{ display: "flex", flexGrow: 1, justifyContent: "space-between", marginTop: 24 }}>
          {words({ width: spec.name.maxWidth })}
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", height: Math.max(cardHeight(layout), 0) }}>
            <TraderCard c={c} layout={layout} />
          </div>
        </div>
      ) : (
        words({ flexGrow: 1, marginTop: 40 })
      )}
    </Frame>
  );
}

function plateDesign(card: ShareCardDraft, size: ShareImageSize, c: Palette) {
  const layout = plateLayout(card, size);
  if (size === "story") return <Story c={c} layout={layout} />;
  if (size === "square") return <Square c={c} layout={layout} />;
  return <LinkPreview c={c} layout={layout} />;
}

const DESIGNS: Record<ShareDesign, (card: ShareCardDraft, size: ShareImageSize, c: Palette) => ReactElement> = {
  plate: plateDesign,
  poster: posterElement,
  index: tilesElement,
  slip: slipElement,
};

/** The card in the design and palette it carries; a card without them is the Plate design on Paper. */
function plateElement(card: ShareCardDraft, size: ShareImageSize) {
  const design = DESIGNS[card.design ?? DEFAULT_SHARE_DESIGN] ?? plateDesign;
  const palette = PALETTES[card.palette ?? DEFAULT_SHARE_PALETTE] ?? PALETTES.paper;
  return design(card, size, palette);
}

/** The Plate Index look's share images. */
export const plateShare: ShareLook = { element: plateElement, fonts: plateFonts };
