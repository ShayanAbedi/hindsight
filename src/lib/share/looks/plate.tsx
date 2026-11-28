import type { CSSProperties, ReactNode } from "react";
import { SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { APP } from "@/lib/config";
import { pieceDataUrl, type PiecePalette } from "@/lib/piece/svg";
import type { ShareLook } from "./index";
import { PLATE_FONT_FILES, plateFonts } from "./plate/fonts";
import { NAME_LEADING, NAME_TRACKING, PLATE_SPEC, ROAST_LEADING, plateLayout, type PlateLayout, type PlateStat, type TextBlock } from "./plate/layout";

/**
 * The Plate Index share images: the person's piece as a flat plate on the
 * six-column hairline grid, titled with the archetype like a catalogue entry.
 * The renderer takes flex layout, solid colours, borders, text and images
 * only, and every element with more than one child must be a flex container.
 */

const C = {
  paper: "#F5F4F0",
  sheet: "#FBFAF7",
  ink: "#161616",
  grey: "#66645F",
  hair: "#D8D5CD",
  /** The grid lines: the ink at about 7% on the paper, as a solid colour. */
  grid: "#E8E7E2",
} as const;

/** The piece in this look. Its accent is the card's only colour. */
const PIECE: PiecePalette = { ink: C.ink, soft: "#A3A097", accent: "#1F3BDB", rule: "#CFCCC3" };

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

/** The plate: a hairline square holding the piece. */
function Plate({ layout, side }: { layout: PlateLayout; side: number }) {
  const spec = PLATE_SPEC[layout.size];
  const inner = Math.round(side - spec.rule * 2 - side * 0.09);
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: side, height: side, border: `${spec.rule}px solid ${C.ink}`, background: C.sheet, flexShrink: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn by the image renderer, not a browser */}
      <img src={pieceDataUrl(layout.piece!, PIECE)} width={inner} height={inner} />
    </div>
  );
}

function StatValue({ stat, layout, stacked }: { stat: PlateStat; layout: PlateLayout; stacked: boolean }) {
  const spec = PLATE_SPEC[layout.size];
  if (stat.tickers) {
    return (
      <div style={stacked ? { display: "flex", flexDirection: "column", alignItems: "flex-start" } : { display: "flex", height: spec.figure, alignItems: "flex-end" }}>
        {stat.tickers.map((t, i) => (
          <div key={t} style={{ display: "flex", fontFamily: MONO, fontWeight: 500, fontSize: spec.ticker, lineHeight: 1.22, letterSpacing: 0.02 * spec.ticker, marginLeft: !stacked && i ? spec.ticker * 0.55 : 0 }}>
            {t}
          </div>
        ))}
      </div>
    );
  }
  return <div style={{ display: "flex", fontFamily: SERIF, fontSize: spec.figure, lineHeight: 1, letterSpacing: NAME_TRACKING * spec.figure }}>{stat.value}</div>;
}

/** The counts and tickers as a row of columns under one ink rule. */
function StatRow({ layout }: { layout: PlateLayout }) {
  const spec = PLATE_SPEC[layout.size];
  if (layout.stats.length === 0) return null;
  return (
    <div style={{ display: "flex", borderTop: `${spec.rule}px solid ${C.ink}`, paddingTop: spec.label * 0.7, background: C.paper }}>
      {layout.stats.map((stat) => (
        <div key={stat.label} style={{ display: "flex", flexDirection: "column", flexGrow: stat.tickers ? 1.5 : 1, flexBasis: 0 }}>
          <Mono size={spec.label}>{stat.label.toUpperCase()}</Mono>
          <div style={{ display: "flex", marginTop: spec.label * 0.4 }}>
            <StatValue stat={stat} layout={layout} stacked={false} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** The same, stacked in the narrow column beside the plate. */
function StatStack({ layout, width }: { layout: PlateLayout; width: number }) {
  const spec = PLATE_SPEC[layout.size];
  return (
    <div style={{ display: "flex", flexDirection: "column", width }}>
      {layout.stats.map((stat, i) => (
        <div key={stat.label} style={{ display: "flex", flexDirection: "column", borderTop: `${i === 0 ? spec.rule : 1}px solid ${i === 0 ? C.ink : C.hair}`, padding: `${spec.label * 0.6}px 0 ${spec.label * 0.9}px`, background: C.paper }}>
          <Mono size={spec.label}>{stat.label.toUpperCase()}</Mono>
          <div style={{ display: "flex", marginTop: spec.label * 0.45 }}>
            <StatValue stat={stat} layout={layout} stacked />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Dollar figures, present only when the person opted in. */
function Dollars({ layout, inline = false }: { layout: PlateLayout; inline?: boolean }) {
  const spec = PLATE_SPEC[layout.size];
  if (layout.dollars.length === 0) return null;
  if (inline) {
    return (
      <Mono size={spec.label} color={C.ink} weight={500} tracking={0.04}>
        {layout.dollars.map((d) => `${d.label.toUpperCase()} ${d.value}`).join("   ·   ")}
      </Mono>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {layout.dollars.map((d) => (
        <div key={d.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: `1px solid ${C.hair}`, padding: `${spec.label * 0.55}px 0`, background: C.paper }}>
          <Mono size={spec.label}>{d.label.toUpperCase()}</Mono>
          <div style={{ display: "flex", fontFamily: MONO, fontWeight: 500, fontSize: spec.ticker, lineHeight: 1 }}>{d.value}</div>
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

/** Gaps above the plate and above the name on the story, tighter when the plate takes the full width. */
const STORY_GAPS = { wide: { top: 36, name: 40, row: 30 }, side: { top: 44, name: 52, row: 44 } } as const;

/** Height of everything on the story except the plate, with the given gaps. */
function storyRest(layout: PlateLayout, gaps: { top: number; name: number }): number {
  const spec = PLATE_SPEC.story;
  const name = layout.name.lines.length * layout.name.fontSize * NAME_LEADING;
  const roast = layout.roast.lines.length * layout.roast.fontSize * ROAST_LEADING + layout.roast.fontSize * 0.85;
  const dollars = layout.dollars.length * (spec.ticker + spec.label * 1.1 + 1);
  const header = spec.brand * 1.4 + spec.rule;
  const footer = spec.label * 2.1 + spec.rule;
  return spec.pad * 2 + header + gaps.top + 16 + spec.label * 1.2 + gaps.name + name + roast + dollars + footer;
}

function Story({ layout }: { layout: PlateLayout }) {
  const spec = PLATE_SPEC.story;
  const { width, height } = SHARE_IMAGE_DIMENSIONS.story;
  const inner = width - spec.pad * 2;
  const gap = 30;
  // The piece takes the full width when the words leave room for it and a row of figures; otherwise the figures stack beside it.
  const rowHeight = spec.label * 2.3 + spec.figure + STORY_GAPS.wide.row;
  const wide = layout.piece != null && storyRest(layout, STORY_GAPS.wide) + inner + rowHeight + 8 <= height;
  const gaps = wide ? STORY_GAPS.wide : STORY_GAPS.side;
  return (
    <Frame size="story">
      <Header layout={layout} />
      {layout.piece ? (
        <div style={{ display: "flex", flexDirection: "column", marginTop: gaps.top }}>
          {wide ? (
            <Plate layout={layout} side={inner} />
          ) : (
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <Plate layout={layout} side={spec.plate} />
              <div style={{ display: "flex", marginLeft: gap }}>
                <StatStack layout={layout} width={inner - spec.plate - gap} />
              </div>
            </div>
          )}
          <Mono size={spec.label} style={{ marginTop: 16 }}>
            {`PL. ${String(layout.piece.tiles.length).padStart(2, "0")} OF ${String(layout.piece.tiles.length).padStart(2, "0")} · COMPLETE`}
          </Mono>
          <div style={{ display: "flex", marginTop: gaps.name }}>
            <Name layout={layout} />
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", marginTop: 150 }}>
          <Name layout={layout} />
        </div>
      )}
      <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.85 }}>
        <Roast layout={layout} />
      </div>
      <div style={grow} />
      {wide || !layout.piece ? (
        <div style={{ display: "flex", flexDirection: "column", marginBottom: gaps.row }}>
          <StatRow layout={layout} />
        </div>
      ) : null}
      <Dollars layout={layout} />
      <Footer layout={layout} />
    </Frame>
  );
}

function Square({ layout }: { layout: PlateLayout }) {
  const spec = PLATE_SPEC.square;
  return (
    <Frame size="square">
      <Header layout={layout} />
      {layout.piece ? (
        <div style={{ display: "flex", marginTop: 30 }}>
          <Plate layout={layout} side={spec.plate} />
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 36, width: spec.name.maxWidth }}>
            <Name layout={layout} />
            <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.8 }}>
              <Roast layout={layout} />
            </div>
          </div>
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
      <StatRow layout={layout} />
      <div style={{ display: "flex", flexDirection: "column", marginTop: 22 }}>
        <Dollars layout={layout} />
        <Footer layout={layout} />
      </div>
    </Frame>
  );
}

function LinkPreview({ layout }: { layout: PlateLayout }) {
  const spec = PLATE_SPEC.og;
  // One real column element: the renderer lays a fragment's children out as a row.
  const words = (style: CSSProperties) => (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, ...style }}>
      <Name layout={layout} />
      <div style={{ display: "flex", marginTop: layout.roast.fontSize * 0.7 }}>
        <Roast layout={layout} />
      </div>
      <div style={grow} />
      <StatRow layout={layout} />
      {layout.dollars.length > 0 ? (
        <div style={{ display: "flex", marginTop: 12 }}>
          <Dollars layout={layout} inline />
        </div>
      ) : null}
    </div>
  );
  return (
    <Frame size="og">
      {/* No room for a footer at this shape: the address rides in the header. */}
      <Header layout={layout} right={`${layout.header} · ${layout.address}`} />
      {layout.piece ? (
        <div style={{ display: "flex", flexGrow: 1, marginTop: 24 }}>
          <Plate layout={layout} side={spec.plate} />
          {words({ marginLeft: 44, width: spec.name.maxWidth, flexGrow: 0 })}
        </div>
      ) : (
        words({ marginTop: 40 })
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
