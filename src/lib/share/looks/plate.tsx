import type { CSSProperties, ReactNode } from "react";
import { SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { APP } from "@/lib/config";
import type { ShareLook } from "./index";
import { PLATE_FONT_FILES, plateFonts } from "./plate/fonts";
import { CARD_HEAD, NAME_LEADING, NAME_TRACKING, PLATE_SPEC, ROAST_LEADING, STANDING_LEADING, cardColumns, cardHeight, plateLayout, type PlateLayout, type PlateStat, type TextBlock } from "./plate/layout";

/**
 * The Plate Index share images: the finished Trader Card on the six-column
 * hairline grid, titled with the archetype like a catalogue entry. The
 * renderer takes flex layout, solid colours, borders, text and images only,
 * and every element with more than one child must be a flex container. No
 * style value may be undefined.
 */

const C = {
  paper: "#F5F4F0",
  sheet: "#FBFAF7",
  ink: "#161616",
  grey: "#66645F",
  hair: "#D8D5CD",
  /** The grid lines: the ink at about 7% on the paper, as a solid colour. */
  grid: "#E8E7E2",
  /** The look's one colour: the card's best line. */
  blue: "#1F3BDB",
} as const;

const SERIF = PLATE_FONT_FILES.serif.family;
const SANS = PLATE_FONT_FILES.sans.family;
const MONO = PLATE_FONT_FILES.mono.family;

function Mono({ size, color = C.grey, weight = 400, tracking = 0.09, children, style }: { size: number; color?: string; weight?: 400 | 500; tracking?: number; children: ReactNode; style?: CSSProperties }) {
  return <div style={{ display: "flex", fontFamily: MONO, fontWeight: weight, fontSize: size, lineHeight: 1.2, letterSpacing: tracking * size, color, whiteSpace: "nowrap", ...style }}>{children}</div>;
}

/** Each line is one text node, so the renderer shapes it whole. */
function Lines({ block, family, leading, tracking = 0, color = C.ink }: { block: TextBlock; family: string; leading: number; tracking?: number; color?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {block.lines.map((line, i) => (
        <div key={i} style={{ display: "flex", fontFamily: family, fontWeight: 400, fontSize: block.fontSize, lineHeight: leading, letterSpacing: tracking * block.fontSize, color, whiteSpace: "nowrap" }}>
          {line}
        </div>
      ))}
    </div>
  );
}

function Grid({ width, height, pad }: { width: number; height: number; pad: number }) {
  const column = (width - pad * 2) / 6;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width, height, display: "flex" }}>
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} style={{ position: "absolute", left: Math.round(pad + i * column), top: 0, width: 1, height, background: C.grid }} />
      ))}
    </div>
  );
}

function Frame({ size, children }: { size: ShareImageSize; children: ReactNode }) {
  const { width, height } = SHARE_IMAGE_DIMENSIONS[size];
  const { pad } = PLATE_SPEC[size];
  return (
    <div style={{ width, height, display: "flex", flexDirection: "column", position: "relative", background: C.paper, color: C.ink, fontFamily: SANS, padding: pad }}>
      <Grid width={width} height={height} pad={pad} />
      {children}
    </div>
  );
}

function Header({ layout, right }: { layout: PlateLayout; right?: string }) {
  const spec = PLATE_SPEC[layout.size];
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: `${spec.rule}px solid ${C.ink}`, paddingBottom: spec.brand * 0.4, background: C.paper }}>
      <div style={{ display: "flex", fontFamily: SANS, fontWeight: 600, fontSize: spec.brand, lineHeight: 1, letterSpacing: -0.01 * spec.brand }}>{APP.name}</div>
      <Mono size={spec.label}>{right ?? layout.header}</Mono>
    </div>
  );
}

/** The Trader Card: a header, then six ruled lines of name, bar and score. */
function TraderCard({ layout }: { layout: PlateLayout }) {
  const spec = PLATE_SPEC[layout.size];
  const card = layout.card!;
  const { width, row, notes } = spec.card;
  // The renderer sizes a percentage against the wrong box inside a growing flex child, so every column is measured in px.
  const { padX, name: nameWidth, score: scoreWidth, track: trackWidth } = cardColumns(layout.size);
  const scoreSize = Math.round(row * (notes ? 0.56 : 0.72));
  const barHeight = Math.round(row * 0.2);
  return (
    <div style={{ display: "flex", flexDirection: "column", width, border: `${spec.rule}px solid ${C.ink}`, background: C.sheet, flexShrink: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: Math.round(spec.label * CARD_HEAD), padding: `0 ${padX}px`, borderBottom: `${spec.rule}px solid ${C.ink}` }}>
        <Mono size={spec.label} color={C.ink}>
          TRADER CARD
        </Mono>
        <Mono size={spec.label}>{card.number ? `${card.number.toUpperCase()} · 2026` : "2026"}</Mono>
      </div>
      {card.lines.map((line, i) => (
        <div key={line.id} style={{ display: "flex", alignItems: "center", height: row, padding: `0 ${padX}px`, borderTop: `${i === 0 ? 0 : 1}px solid ${C.hair}` }}>
          <div style={{ display: "flex", flexDirection: "column", width: nameWidth, flexShrink: 0 }}>
            <Mono size={spec.label} color={C.ink}>
              {line.name.toUpperCase()}
            </Mono>
            {line.noteText ? (
              <div style={{ display: "flex", fontFamily: SANS, fontSize: line.noteText.fontSize, lineHeight: 1.25, color: C.grey, marginTop: spec.label * 0.3, whiteSpace: "nowrap" }}>{line.noteText.lines[0] ?? ""}</div>
            ) : null}
          </div>
          <div style={{ display: "flex", width: trackWidth, height: barHeight, flexShrink: 0, border: `1px solid ${C.hair}`, background: C.paper }}>
            <div style={{ display: "flex", width: Math.round(((trackWidth - 2) * line.score) / 100), height: barHeight - 2, background: line.id === card.marked ? C.blue : C.ink }} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", width: scoreWidth, flexShrink: 0, fontFamily: SERIF, fontSize: scoreSize, lineHeight: 1, letterSpacing: NAME_TRACKING * scoreSize }}>{String(line.score)}</div>
        </div>
      ))}
    </div>
  );
}

function FactValue({ stat, layout }: { stat: PlateStat; layout: PlateLayout }) {
  const spec = PLATE_SPEC[layout.size];
  if (stat.text) return <Lines block={stat.text} family={SERIF} leading={STANDING_LEADING} tracking={NAME_TRACKING} />;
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
function Facts({ layout, widths }: { layout: PlateLayout; widths?: number[] }) {
  const spec = PLATE_SPEC[layout.size];
  if (layout.facts.length === 0) return null;
  return (
    <div style={{ display: "flex", borderTop: `${spec.rule}px solid ${C.ink}`, paddingTop: spec.label * 0.7, background: C.paper }}>
      {layout.facts.map((stat, i) => (
        <div key={stat.label} style={widths?.[i] ? { display: "flex", flexDirection: "column", width: widths[i], flexShrink: 0 } : { display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0 }}>
          <Mono size={spec.label}>{stat.label.toUpperCase()}</Mono>
          <div style={{ display: "flex", marginTop: spec.label * 0.45 }}>
            <FactValue stat={stat} layout={layout} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Footer({ layout }: { layout: PlateLayout }) {
  const spec = PLATE_SPEC[layout.size];
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `${spec.rule}px solid ${C.ink}`, paddingTop: spec.label * 0.7, background: C.paper }}>
      <Mono size={spec.label}>MAKE YOURS</Mono>
      <Mono size={spec.label * 1.15} color={C.ink} weight={500} tracking={0.02}>
        {layout.address}
      </Mono>
    </div>
  );
}

function Name({ layout }: { layout: PlateLayout }) {
  return <Lines block={layout.name} family={SERIF} leading={NAME_LEADING} tracking={NAME_TRACKING} />;
}

function Roast({ layout }: { layout: PlateLayout }) {
  return <Lines block={layout.roast} family={SANS} leading={ROAST_LEADING} />;
}

const grow: CSSProperties = { display: "flex", flexGrow: 1 };

/** Column widths for the facts, by what each holds: a figure, a stack of tickers, a sentence. */
function factWidths(layout: PlateLayout, total: number): number[] {
  const spec = PLATE_SPEC[layout.size];
  const fixed = layout.facts.map((f) => (f.text ? 0 : f.tickers ? spec.ticker * 5.2 : Math.max(spec.figure * 2.3, spec.label * 9)));
  const used = fixed.reduce((sum, w) => sum + w, 0);
  const flexible = fixed.filter((w) => w === 0).length;
  return fixed.map((w) => Math.round(w === 0 ? (total - used) / flexible : flexible === 0 ? (w / used) * total : w));
}

function Story({ layout }: { layout: PlateLayout }) {
  const spec = PLATE_SPEC.story;
  const inner = SHARE_IMAGE_DIMENSIONS.story.width - spec.pad * 2;
  return (
    <Frame size="story">
      <Header layout={layout} />
      <div style={{ display: "flex", marginTop: layout.card ? 64 : 150 }}>
        <Name layout={layout} />
      </div>
      <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.8 }}>
        <Roast layout={layout} />
      </div>
      <div style={grow} />
      {layout.card ? <TraderCard layout={layout} /> : null}
      <div style={{ display: "flex", flexDirection: "column", marginTop: 44, marginBottom: 44 }}>
        <Facts layout={layout} widths={layout.card ? factWidths(layout, inner) : undefined} />
      </div>
      <Footer layout={layout} />
    </Frame>
  );
}

function Square({ layout }: { layout: PlateLayout }) {
  const spec = PLATE_SPEC.square;
  const inner = SHARE_IMAGE_DIMENSIONS.square.width - spec.pad * 2;
  return (
    <Frame size="square">
      <Header layout={layout} />
      {layout.card ? (
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 34 }}>
          <div style={{ display: "flex", flexDirection: "column", width: spec.name.maxWidth }}>
            <Name layout={layout} />
            <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.8 }}>
              <Roast layout={layout} />
            </div>
          </div>
          <TraderCard layout={layout} />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", marginTop: 70 }}>
          <Name layout={layout} />
          <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.9 }}>
            <Roast layout={layout} />
          </div>
        </div>
      )}
      <div style={grow} />
      <Facts layout={layout} widths={layout.card ? factWidths(layout, inner) : undefined} />
      <div style={{ display: "flex", flexDirection: "column", marginTop: 26 }}>
        <Footer layout={layout} />
      </div>
    </Frame>
  );
}

function LinkPreview({ layout }: { layout: PlateLayout }) {
  const spec = PLATE_SPEC.og;
  // One real column element: the renderer lays a fragment's children out as a row.
  const words = (style: CSSProperties) => (
    <div style={{ display: "flex", flexDirection: "column", ...style }}>
      <Name layout={layout} />
      <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.7 }}>
        <Roast layout={layout} />
      </div>
      <div style={grow} />
      <Facts layout={layout} widths={layout.card ? factWidths(layout, spec.name.maxWidth) : undefined} />
    </div>
  );
  return (
    <Frame size="og">
      {/* No room for a footer at this shape: the address rides in the header. */}
      <Header layout={layout} right={`${layout.header} · ${layout.address}`} />
      {layout.card ? (
        <div style={{ display: "flex", flexGrow: 1, justifyContent: "space-between", marginTop: 24 }}>
          {words({ width: spec.name.maxWidth })}
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", height: Math.max(cardHeight(layout), 0) }}>
            <TraderCard layout={layout} />
          </div>
        </div>
      ) : (
        words({ flexGrow: 1, marginTop: 40 })
      )}
    </Frame>
  );
}

function plateElement(card: ShareCardDraft, size: ShareImageSize) {
  const layout = plateLayout(card, size);
  if (size === "story") return <Story layout={layout} />;
  if (size === "square") return <Square layout={layout} />;
  return <LinkPreview layout={layout} />;
}

/** The Plate Index look's share images. */
export const plateShare: ShareLook | undefined = { element: plateElement, fonts: plateFonts };
