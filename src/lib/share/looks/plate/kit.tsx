import type { CSSProperties, ReactNode } from "react";
import { SHARE_IMAGE_DIMENSIONS, type ScoreId, type ShareImageSize } from "@/lib/contracts";
import { BrandMark } from "@/components/brand/Logo";
import { APP } from "@/lib/config";
import { PLATE_FONT_FILES } from "./fonts";
import { NAME_TRACKING, PLATE_SPEC, type TextBlock } from "./layout";
import type { Palette } from "./palettes";

/**
 * Drawing pieces every Plate Index share design is built from. The renderer
 * takes flex layout, solid colours, borders, text and images only; every
 * element with more than one child must be a flex container, and no style
 * value may be undefined. Each piece takes the palette as `c`.
 */

export const SERIF = PLATE_FONT_FILES.serif.family;
export const SANS = PLATE_FONT_FILES.sans.family;
export const MONO = PLATE_FONT_FILES.mono.family;

export const grow: CSSProperties = { display: "flex", flexGrow: 1 };

export function Mono({ size, color, weight = 400, tracking = 0.09, children, style }: { size: number; color: string; weight?: 400 | 500; tracking?: number; children: ReactNode; style?: CSSProperties }) {
  return <div style={{ display: "flex", fontFamily: MONO, fontWeight: weight, fontSize: size, lineHeight: 1.2, letterSpacing: tracking * size, color, whiteSpace: "nowrap", ...style }}>{children}</div>;
}

/** Each line is one text node, so the renderer shapes it whole. */
export function Lines({ block, family, leading, tracking = 0, color, align = "flex-start" }: { block: TextBlock; family: string; leading: number; tracking?: number; color: string; align?: "flex-start" | "center" | "flex-end" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align }}>
      {block.lines.map((line, i) => (
        <div key={i} style={{ display: "flex", fontFamily: family, fontWeight: 400, fontSize: block.fontSize, lineHeight: leading, letterSpacing: tracking * block.fontSize, color, whiteSpace: "nowrap" }}>
          {line}
        </div>
      ))}
    </div>
  );
}

function Grid({ c, width, height, pad }: { c: Palette; width: number; height: number; pad: number }) {
  const column = (width - pad * 2) / 6;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width, height, display: "flex" }}>
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} style={{ position: "absolute", left: Math.round(pad + i * column), top: 0, width: 1, height, background: c.grid }} />
      ))}
    </div>
  );
}

/** The page: the ground, the six-column grid, then the design. */
export function Frame({ c, size, children }: { c: Palette; size: ShareImageSize; children: ReactNode }) {
  const { width, height } = SHARE_IMAGE_DIMENSIONS[size];
  const { pad } = PLATE_SPEC[size];
  return (
    <div style={{ width, height, display: "flex", flexDirection: "column", position: "relative", background: c.ground, color: c.ink, fontFamily: SANS, padding: pad }}>
      <Grid c={c} width={width} height={height} pad={pad} />
      {children}
    </div>
  );
}

/** The logo as on the site: the mirror standing on the baseline of the name, which is set in the serif's italic. */
export function Brand({ c, size }: { c: Palette; size: number }) {
  const type = size * 1.5;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: type * 0.26 }}>
      <div style={{ display: "flex", marginBottom: type * 0.1 }}>
        <BrandMark height={type * 0.75} color={c.ink} />
      </div>
      <div style={{ display: "flex", fontFamily: SERIF, fontStyle: "italic", fontSize: type, lineHeight: 1, letterSpacing: -0.03 * type, color: c.ink }}>{APP.name}</div>
    </div>
  );
}

/** The app's mark and name over an ink rule, with a mono note at the right. */
export function Header({ c, size, right }: { c: Palette; size: ShareImageSize; right: string }) {
  const spec = PLATE_SPEC[size];
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: `${spec.rule}px solid ${c.ink}`, paddingBottom: spec.brand * 0.4, background: c.ground }}>
      <Brand c={c} size={spec.brand} />
      <Mono size={spec.label} color={c.grey}>
        {right}
      </Mono>
    </div>
  );
}

export function Footer({ c, size, address }: { c: Palette; size: ShareImageSize; address: string }) {
  const spec = PLATE_SPEC[size];
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `${spec.rule}px solid ${c.ink}`, paddingTop: spec.label * 0.7, background: c.ground }}>
      <Mono size={spec.label} color={c.grey}>
        MAKE YOURS
      </Mono>
      <Mono size={spec.label * 1.15} color={c.ink} weight={500} tracking={0.02}>
        {address}
      </Mono>
    </div>
  );
}

/** The look's one mark: a small square in the accent. */
export function MarkSquare({ c, size }: { c: Palette; size: number }) {
  return <div style={{ display: "flex", width: size, height: size, background: c.mark, flexShrink: 0 }} />;
}

/** Six scores as rows of name, bar and figure. Every width is in px: the renderer mis-sizes percentages inside a growing flex child. */
export function ScoreRows({ c, lines, marked, width, row, label }: { c: Palette; lines: { id: ScoreId; name: string; score: number }[]; marked: ScoreId | null; width: number; row: number; label: number }) {
  const nameWidth = Math.round(label * 7.2);
  const scoreSize = Math.round(Math.min(row * 0.66, label * 2.6));
  const scoreWidth = Math.round(scoreSize * 1.25);
  const track = width - nameWidth - scoreWidth;
  const barHeight = Math.max(8, Math.round(Math.min(row * 0.22, label * 0.8)));
  return (
    <div style={{ display: "flex", flexDirection: "column", width }}>
      {lines.map((line, i) => (
        <div key={line.id} style={{ display: "flex", alignItems: "center", height: row, borderTop: `${i === 0 ? 0 : 1}px solid ${c.hair}` }}>
          <Mono size={label} color={c.ink} style={{ width: nameWidth, flexShrink: 0 }}>
            {line.name.toUpperCase()}
          </Mono>
          <div style={{ display: "flex", width: track, height: barHeight, flexShrink: 0, border: `1px solid ${c.hair}`, background: c.ground }}>
            <div style={{ display: "flex", width: Math.round(((track - 2) * line.score) / 100), height: barHeight - 2, background: line.id === marked ? c.mark : c.bar }} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", width: scoreWidth, flexShrink: 0, fontFamily: SERIF, fontSize: scoreSize, lineHeight: 1, letterSpacing: NAME_TRACKING * scoreSize, color: c.ink }}>{String(line.score)}</div>
        </div>
      ))}
    </div>
  );
}
