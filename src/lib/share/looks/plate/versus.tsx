import type { ShareCardDraft } from "@/lib/contracts";
import { appAddress } from "../../format";
import { drawable } from "../../text";
import { compareCards, tallyText, type Versus, type VersusSide } from "../../versus";
import { plateMetrics } from "./fonts";
import { Frame, Header, Lines, MarkSquare, Mono, SERIF } from "./kit";
import { NAME_LEADING, NAME_TRACKING, PLATE_SPEC, block, type TextBlock } from "./layout";
import { PALETTES, type Palette } from "./palettes";

/**
 * The head-to-head link preview: two cards, the six scores side by side, the
 * tally in the middle. Drawn at the link-preview shape only, on Paper.
 */

const SIDE = { maxWidth: 350, maxLines: 2, maxSize: 62, minSize: 30 };
const ROW = 42;
const BAR = 300;
const SCORE = 64;
const MIDDLE = 1104 - (BAR + SCORE) * 2;

export interface VersusLayout {
  a: { label: TextBlock; sub: string };
  b: { label: TextBlock; sub: string };
  tally: string;
  /** "SAM TAKES IT" or "A DRAW". */
  verdict: string;
  vs: Versus;
  address: string;
}

type Card = Pick<ShareCardDraft, "card" | "name" | "archetype">;

function side(card: Card): VersusLayout["a"] {
  // A name the serif cannot draw falls back to the archetype.
  const name = card.name ? drawable(card.name, plateMetrics("serif")) : "";
  return {
    label: block("serif", name || card.archetype.name, SIDE, NAME_TRACKING),
    sub: name ? card.archetype.name.toUpperCase() : "2026 TRADER CARD",
  };
}

/** Null when the two cards cannot be compared. */
export function versusLayout(a: Card, b: Card): VersusLayout | null {
  const vs = compareCards(a, b);
  if (!vs) return null;
  const sa = side(a);
  const sb = side(b);
  const winner = vs.winner === "draw" ? null : vs.winner === "a" ? sa : sb;
  return {
    a: sa,
    b: sb,
    tally: tallyText(vs),
    verdict: winner ? `${winner.label.lines.join(" ").toUpperCase()} TAKES IT` : "A DRAW",
    vs,
    address: appAddress(),
  };
}

function Bar({ c, score, won, from }: { c: Palette; score: number; won: boolean; from: "left" | "right" }) {
  return (
    <div style={{ display: "flex", justifyContent: from === "right" ? "flex-end" : "flex-start", width: BAR, height: 12, flexShrink: 0, border: `1px solid ${c.hair}`, background: c.sheet }}>
      <div style={{ display: "flex", width: Math.round(((BAR - 2) * score) / 100), height: 10, background: won ? c.mark : c.bar }} />
    </div>
  );
}

function Score({ c, score, won, align }: { c: Palette; score: number; won: boolean; align: "flex-start" | "flex-end" }) {
  return <div style={{ display: "flex", justifyContent: align, width: SCORE, flexShrink: 0, fontFamily: SERIF, fontSize: 38, lineHeight: 1, letterSpacing: NAME_TRACKING * 38, color: won ? c.mark : c.ink }}>{String(score)}</div>;
}

function Side({ c, side: s, align, won }: { c: Palette; side: VersusLayout["a"]; align: "flex-start" | "flex-end"; won: boolean }) {
  const label = PLATE_SPEC.og.label;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align, justifyContent: "flex-end", width: SIDE.maxWidth }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: label * 0.6 }}>
        {won ? <MarkSquare c={c} size={Math.round(label * 0.8)} /> : null}
        <Mono size={label} color={c.grey} style={{ marginLeft: won ? label * 0.5 : 0 }}>
          {s.sub}
        </Mono>
      </div>
      <Lines block={s.label} family={SERIF} leading={NAME_LEADING} tracking={NAME_TRACKING} color={c.ink} align={align === "flex-end" ? "flex-end" : "flex-start"} />
    </div>
  );
}

export function versusElement(layout: VersusLayout, c: Palette = PALETTES.paper) {
  const label = PLATE_SPEC.og.label;
  const won = (who: VersusSide) => layout.vs.winner === who;
  return (
    <Frame c={c} size="og">
      <Header c={c} size="og" right={`HEAD TO HEAD · 2026 · ${layout.address}`} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", height: 196, paddingBottom: 18 }}>
        <Side c={c} side={layout.a} align="flex-start" won={won("a")} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", fontFamily: SERIF, fontSize: 136, lineHeight: 0.9, letterSpacing: NAME_TRACKING * 136, color: c.ink }}>{layout.tally}</div>
          <Mono size={label} color={c.ink} weight={500} style={{ marginTop: label * 0.4 }}>
            {layout.verdict}
          </Mono>
        </div>
        <Side c={c} side={layout.b} align="flex-end" won={won("b")} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", borderTop: `${PLATE_SPEC.og.rule}px solid ${c.ink}`, background: c.ground }}>
        {layout.vs.lines.map((line, i) => (
          <div key={line.id} style={{ display: "flex", alignItems: "center", height: ROW, borderTop: `${i === 0 ? 0 : 1}px solid ${c.hair}` }}>
            <Score c={c} score={line.a} won={line.winner === "a"} align="flex-start" />
            <Bar c={c} score={line.a} won={line.winner === "a"} from="right" />
            <div style={{ display: "flex", justifyContent: "center", width: MIDDLE, flexShrink: 0 }}>
              <Mono size={label} color={c.ink}>
                {line.name.toUpperCase()}
              </Mono>
            </div>
            <Bar c={c} score={line.b} won={line.winner === "b"} from="left" />
            <Score c={c} score={line.b} won={line.winner === "b"} align="flex-end" />
          </div>
        ))}
      </div>
    </Frame>
  );
}
