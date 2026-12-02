import type { ReactNode } from "react";
import { SHARE_IMAGE_DIMENSIONS, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { cardFacts, fitWords, shortFacts, type CardFacts } from "./facts";
import { Brand, Frame, Lines, MarkSquare, Mono, SANS, SERIF } from "./kit";
import { NAME_LEADING, NAME_TRACKING, PLATE_SPEC, ROAST_LEADING, type TextBlock, type TextBox } from "./layout";
import type { Palette } from "./palettes";

/**
 * Slip: the year itemised in the mono, the way a till prints it. The
 * year's facts, then the six scores as line items, then the archetype as the
 * total. No prices: every item is a count, a ticker or a score.
 */

interface SlipSpec {
  /** The slip of paper. */
  width: number;
  pad: number;
  /** A line item's type size and row height. */
  item: number;
  row: number;
  name: TextBox;
  roast: TextBox;
  /** Height the archetype and the roast may take together. */
  room: number;
}

const SPEC: Record<ShareImageSize, SlipSpec> = {
  story: { width: 860, pad: 64, item: 33, row: 64, name: { maxWidth: 728, maxLines: 2, maxSize: 124, minSize: 60 }, roast: { maxWidth: 728, maxLines: 8, maxSize: 33, minSize: 24 }, room: 520 },
  square: { width: 952, pad: 44, item: 26, row: 50, name: { maxWidth: 860, maxLines: 2, maxSize: 112, minSize: 48 }, roast: { maxWidth: 860, maxLines: 4, maxSize: 28, minSize: 19 }, room: 330 },
  og: { width: 1104, pad: 30, item: 20, row: 36, name: { maxWidth: 500, maxLines: 2, maxSize: 58, minSize: 32 }, roast: { maxWidth: 500, maxLines: 5, maxSize: 19, minSize: 15 }, room: 222 },
};

export interface SlipItem {
  label: string;
  value: string;
  /** The accent mark beside the value: the card's best line. */
  marked?: boolean;
}

export interface SlipLayout {
  size: ShareImageSize;
  facts: CardFacts;
  /** "2026 · NO. 0007" */
  stamp: string;
  items: SlipItem[];
  scores: SlipItem[];
  name: TextBlock;
  roast: TextBlock;
  /** The line under the total: where the card stands. */
  foot: string | null;
}

export function slipLayout(card: ShareCardDraft, size: ShareImageSize): SlipLayout {
  const facts = cardFacts(card);
  const spec = SPEC[size];
  const items = shortFacts(facts, size === "og" ? 3 : 4).map((f) => ({ label: f.label, value: (f.tickers ? f.tickers[0] : (f.value ?? "")).toUpperCase() }));
  const scores = facts.lines.map((l) => ({ label: l.name, value: String(l.score), marked: l.id === facts.marked }));
  const words = fitWords(facts.name, facts.roast, spec.name, spec.roast, spec.room, spec.roast.maxSize * 0.6, NAME_TRACKING);
  return {
    size,
    facts,
    stamp: ["2026", facts.number].filter(Boolean).join(" · ").toUpperCase(),
    items,
    scores,
    name: words.name,
    roast: words.roast,
    foot: facts.standing ? facts.standing.toUpperCase() : null,
  };
}

function Dashes({ c }: { c: Palette }) {
  return <div style={{ display: "flex", height: 0, borderTop: `2px dashed ${c.ink}` }} />;
}

function Item({ c, item, spec }: { c: Palette; item: SlipItem; spec: SlipSpec }) {
  return (
    <div style={{ display: "flex", alignItems: "center", height: spec.row }}>
      <Mono size={spec.item} color={c.ink} tracking={0.04}>
        {item.label.toUpperCase()}
      </Mono>
      <div style={{ display: "flex", flexGrow: 1, height: 0, margin: `0 ${spec.item * 0.6}px`, borderTop: `2px dashed ${c.hair}` }} />
      {item.marked ? (
        <div style={{ display: "flex", marginRight: spec.item * 0.5 }}>
          <MarkSquare c={c} size={Math.round(spec.item * 0.62)} />
        </div>
      ) : null}
      <Mono size={spec.item} color={c.ink} weight={500} tracking={0.04}>
        {item.value}
      </Mono>
    </div>
  );
}

function Items({ c, title, items, spec }: { c: Palette; title: string; items: SlipItem[]; spec: SlipSpec }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <Mono size={spec.item * 0.72} color={c.grey} style={{ marginBottom: spec.item * 0.2 }}>
        {title}
      </Mono>
      {items.map((item) => (
        <Item key={item.label} c={c} item={item} spec={spec} />
      ))}
    </div>
  );
}

function Total({ c, layout }: { c: Palette; layout: SlipLayout }) {
  const spec = SPEC[layout.size];
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <Mono size={spec.item * 0.72} color={c.grey}>
        TOTAL
      </Mono>
      <div style={{ display: "flex", marginTop: spec.item * 0.3 }}>
        <Lines block={layout.name} family={SERIF} leading={NAME_LEADING} tracking={NAME_TRACKING} color={c.ink} />
      </div>
      <div style={{ display: "flex", marginTop: spec.roast.maxSize * 0.6 }}>
        <Lines block={layout.roast} family={SANS} leading={ROAST_LEADING} color={c.ink} />
      </div>
    </div>
  );
}

function Head({ c, layout }: { c: Palette; layout: SlipLayout }) {
  const spec = SPEC[layout.size];
  const brand = PLATE_SPEC[layout.size].brand;
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
      <Brand c={c} size={brand} />
      <Mono size={spec.item * 0.8} color={c.grey}>
        {layout.stamp}
      </Mono>
    </div>
  );
}

function Tail({ c, layout }: { c: Palette; layout: SlipLayout }) {
  const spec = SPEC[layout.size];
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {layout.foot ? (
        <Mono size={spec.item * 0.72} color={c.ink} style={{ marginBottom: spec.item * 0.5 }}>
          {layout.foot}
        </Mono>
      ) : null}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Mono size={spec.item * 0.72} color={c.grey}>
          MAKE YOURS
        </Mono>
        <Mono size={spec.item * 0.82} color={c.ink} weight={500} tracking={0.02}>
          {layout.facts.address}
        </Mono>
      </div>
    </div>
  );
}

function Slip({ c, layout, height, children }: { c: Palette; layout: SlipLayout; height?: number; children: ReactNode }) {
  const spec = SPEC[layout.size];
  return (
    <div style={{ display: "flex", flexDirection: "column", width: spec.width, ...(height ? { height } : {}), padding: spec.pad, background: c.sheet, border: `2px solid ${c.ink}` }}>{children}</div>
  );
}

const gap = (px: number) => <div style={{ display: "flex", height: px, flexShrink: 0 }} />;

export function slipElement(card: ShareCardDraft, size: ShareImageSize, c: Palette) {
  const layout = slipLayout(card, size);
  const spec = SPEC[size];
  const g = Math.round(spec.item * 0.9);
  const hasScores = layout.scores.length > 0;

  if (size === "story") {
    return (
      <Frame c={c} size={size}>
        <div style={{ display: "flex", flexGrow: 1, alignItems: "center", justifyContent: "center" }}>
          <Slip c={c} layout={layout}>
            <Head c={c} layout={layout} />
            {gap(g)}
            <Dashes c={c} />
            {gap(g)}
            <Items c={c} title="THE YEAR" items={layout.items} spec={spec} />
            {hasScores ? gap(g) : null}
            {hasScores ? <Dashes c={c} /> : null}
            {hasScores ? gap(g) : null}
            {hasScores ? <Items c={c} title="TRADER CARD · 0 TO 99" items={layout.scores} spec={spec} /> : null}
            {gap(g)}
            <Dashes c={c} />
            {gap(g)}
            <Total c={c} layout={layout} />
            {gap(g)}
            <Dashes c={c} />
            {gap(g)}
            <Tail c={c} layout={layout} />
          </Slip>
        </div>
      </Frame>
    );
  }

  // Square and link preview: the slip fills the frame, with the year and the scores side by side.
  const og = size === "og";
  const { height } = SHARE_IMAGE_DIMENSIONS[size];
  const inner = spec.width - spec.pad * 2 - 4;
  const columnGap = spec.item * 2;
  const column = Math.floor((inner - columnGap) / 2);
  return (
    <Frame c={c} size={size}>
      <Slip c={c} layout={layout} height={height - PLATE_SPEC[size].pad * 2}>
        <Head c={c} layout={layout} />
        {gap(g * 0.8)}
        <Dashes c={c} />
        {gap(g * 0.8)}
        {og ? (
          <div style={{ display: "flex", flexGrow: 1, justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: column }}>
              {hasScores ? <Items c={c} title="THE YEAR" items={layout.items} spec={spec} /> : null}
              <Total c={c} layout={layout} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: column }}>
              {hasScores ? <Items c={c} title="TRADER CARD · 0 TO 99" items={layout.scores} spec={spec} /> : <Items c={c} title="THE YEAR" items={layout.items} spec={spec} />}
              <Tail c={c} layout={layout} />
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ display: "flex", flexDirection: "column", width: hasScores ? column : inner }}>
                <Items c={c} title="THE YEAR" items={layout.items} spec={spec} />
              </div>
              {hasScores ? (
                <div style={{ display: "flex", flexDirection: "column", width: column }}>
                  <Items c={c} title="TRADER CARD · 0 TO 99" items={layout.scores} spec={spec} />
                </div>
              ) : null}
            </div>
            {gap(g * 0.8)}
            <Dashes c={c} />
            {gap(g * 0.8)}
            <Total c={c} layout={layout} />
            <div style={{ display: "flex", flexGrow: 1 }} />
            <Dashes c={c} />
            {gap(g * 0.8)}
            <Tail c={c} layout={layout} />
          </div>
        )}
      </Slip>
    </Frame>
  );
}
