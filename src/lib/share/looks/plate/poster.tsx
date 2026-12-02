import { SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { cardFacts, fitWords, shortFacts, type CardFacts, type Fact } from "./facts";
import { Footer, Frame, Header, Lines, MONO, MarkSquare, Mono, SANS, SERIF, grow } from "./kit";
import { NAME_LEADING, NAME_TRACKING, PLATE_SPEC, ROAST_LEADING, type TextBlock, type TextBox } from "./layout";
import type { Palette } from "./palettes";

/**
 * Poster: the archetype's name as large as the sheet allows, the roast under
 * it, and three facts along the foot.
 */

interface PosterSpec {
  name: TextBox;
  roast: TextBox;
  /** Height the name and the roast may take together. */
  room: number;
  /** A fact's figure and a ticker set as one. */
  figure: number;
  ticker: number;
}

const SPEC: Record<ShareImageSize, PosterSpec> = {
  story: { name: { maxWidth: 920, maxLines: 4, maxSize: 264, minSize: 104 }, roast: { maxWidth: 880, maxLines: 9, maxSize: 46, minSize: 30 }, room: 1150, figure: 124, ticker: 76 },
  square: { name: { maxWidth: 952, maxLines: 2, maxSize: 196, minSize: 76 }, roast: { maxWidth: 900, maxLines: 5, maxSize: 31, minSize: 21 }, room: 560, figure: 78, ticker: 50 },
  og: { name: { maxWidth: 720, maxLines: 2, maxSize: 132, minSize: 56 }, roast: { maxWidth: 700, maxLines: 5, maxSize: 26, minSize: 18 }, room: 400, figure: 58, ticker: 38 },
};

export interface PosterLayout {
  size: ShareImageSize;
  facts: CardFacts;
  /** The mono line over the name: the recap number and where the card stands. */
  kicker: string;
  name: TextBlock;
  roast: TextBlock;
  foot: Fact[];
}

export function posterLayout(card: ShareCardDraft, size: ShareImageSize): PosterLayout {
  const facts = cardFacts(card);
  const spec = SPEC[size];
  const best = facts.best ? `${facts.best.name} ${facts.best.score}` : null;
  const standing = facts.standing ? facts.standing.replace(/, among.*$/, "") : best ? `Best score: ${best}` : null;
  const kicker = [facts.number, standing].filter(Boolean).join(" · ") || "Trader card · 2026";
  const words = fitWords(facts.name, facts.roast, spec.name, spec.roast, spec.room, spec.roast.maxSize * 0.8, NAME_TRACKING);
  return { size, facts, kicker: kicker.toUpperCase(), name: words.name, roast: words.roast, foot: shortFacts(facts, 3) };
}

function FootFact({ c, fact, spec, label }: { c: Palette; fact: Fact; spec: PosterSpec; label: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <Mono size={label} color={c.grey}>
        {fact.label.toUpperCase()}
      </Mono>
      {fact.tickers ? (
        <div style={{ display: "flex", height: spec.figure, alignItems: "flex-end", marginTop: label * 0.4 }}>
          <div style={{ display: "flex", fontFamily: MONO, fontWeight: 500, fontSize: spec.ticker, lineHeight: 1, letterSpacing: -0.02 * spec.ticker, color: c.ink, paddingBottom: spec.figure * 0.1 }}>{fact.tickers[0]}</div>
        </div>
      ) : (
        <div style={{ display: "flex", height: spec.figure, alignItems: "flex-end", marginTop: label * 0.4, fontFamily: SERIF, fontSize: spec.figure, lineHeight: 1, letterSpacing: NAME_TRACKING * spec.figure, color: c.ink }}>{fact.value ?? ""}</div>
      )}
    </div>
  );
}

function Kicker({ c, layout }: { c: Palette; layout: PosterLayout }) {
  const label = PLATE_SPEC[layout.size].label;
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <MarkSquare c={c} size={Math.round(label * 0.9)} />
      <Mono size={label} color={c.ink} style={{ marginLeft: label * 0.6 }}>
        {layout.kicker}
      </Mono>
    </div>
  );
}

function Words({ c, layout }: { c: Palette; layout: PosterLayout }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <Kicker c={c} layout={layout} />
      <div style={{ display: "flex", marginTop: PLATE_SPEC[layout.size].label * 0.9 }}>
        <Lines block={layout.name} family={SERIF} leading={NAME_LEADING} tracking={NAME_TRACKING} color={c.ink} />
      </div>
      <div style={{ display: "flex", marginTop: SPEC[layout.size].roast.maxSize * 0.8 }}>
        <Lines block={layout.roast} family={SANS} leading={ROAST_LEADING} color={c.ink} />
      </div>
    </div>
  );
}

export function posterElement(card: ShareCardDraft, size: ShareImageSize, c: Palette) {
  const layout = posterLayout(card, size);
  const spec = SPEC[size];
  const plate = PLATE_SPEC[size];
  const { facts } = layout;

  if (size === "og") {
    return (
      <Frame c={c} size={size}>
        <Header c={c} size={size} right={`${facts.header} · ${facts.address}`} />
        <div style={{ display: "flex", flexGrow: 1, justifyContent: "space-between", marginTop: 26 }}>
          <div style={{ display: "flex", flexDirection: "column", width: spec.name.maxWidth }}>
            <Words c={c} layout={layout} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", width: 300 }}>
            {layout.foot.map((fact, i) => (
              <div key={fact.label} style={{ display: "flex", flexDirection: "column", borderTop: `${i === 0 ? plate.rule : 1}px solid ${i === 0 ? c.ink : c.hair}`, paddingTop: plate.label * 0.55, paddingBottom: plate.label * 0.5, background: c.ground }}>
                <FootFact c={c} fact={fact} spec={spec} label={plate.label} />
              </div>
            ))}
          </div>
        </div>
      </Frame>
    );
  }

  const inner = SHARE_IMAGE_DIMENSIONS[size].width - plate.pad * 2;
  const column = Math.floor(inner / Math.max(1, layout.foot.length));
  return (
    <Frame c={c} size={size}>
      <Header c={c} size={size} right={facts.header} />
      <div style={{ display: "flex", marginTop: size === "story" ? 84 : 36 }}>
        <Words c={c} layout={layout} />
      </div>
      <div style={grow} />
      {layout.foot.length > 0 ? (
        <div style={{ display: "flex", borderTop: `${plate.rule}px solid ${c.ink}`, paddingTop: plate.label * 0.7, background: c.ground }}>
          {layout.foot.map((fact) => (
            <div key={fact.label} style={{ display: "flex", width: column, flexShrink: 0 }}>
              <FootFact c={c} fact={fact} spec={spec} label={plate.label} />
            </div>
          ))}
        </div>
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", marginTop: size === "story" ? 44 : 26 }}>
        <Footer c={c} size={size} address={facts.address} />
      </div>
    </Frame>
  );
}
