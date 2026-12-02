import { SCORE_IDS, SCORE_NAMES, SHARE_NAME_MAX, type ScoreId, type ShareCardDraft } from "@/lib/contracts";

/**
 * Vs a friend: two Share Cards head to head. Only what both cards already
 * show in public is compared: the six Trader Card scores. Higher takes the
 * line; the scores describe how someone traded, so "takes it" is a game, not
 * a grade.
 */

export type VersusSide = "a" | "b";

export interface VersusLine {
  id: ScoreId;
  name: string;
  /** Whole scores, 0 to 99. */
  a: number;
  b: number;
  /** Each side's fact behind the score. */
  aNote: string;
  bNote: string;
  winner: VersusSide | "draw";
}

export interface Versus {
  lines: VersusLine[];
  tally: { a: number; b: number; draws: number };
  winner: VersusSide | "draw";
}

type Comparable = Pick<ShareCardDraft, "card">;

const whole = (score: number) => Math.max(0, Math.min(99, Math.round(score)));

/** Null when either card has no full Trader Card to compare. */
export function compareCards(a: Comparable, b: Comparable): Versus | null {
  const lines: VersusLine[] = [];
  for (const id of SCORE_IDS) {
    const la = a.card?.lines.find((l) => l.id === id);
    const lb = b.card?.lines.find((l) => l.id === id);
    if (!la || !lb) return null;
    const sa = whole(la.score);
    const sb = whole(lb.score);
    lines.push({ id, name: SCORE_NAMES[id], a: sa, b: sb, aNote: la.note, bNote: lb.note, winner: sa > sb ? "a" : sb > sa ? "b" : "draw" });
  }
  const tally = {
    a: lines.filter((l) => l.winner === "a").length,
    b: lines.filter((l) => l.winner === "b").length,
    draws: lines.filter((l) => l.winner === "draw").length,
  };
  return { lines, tally, winner: tally.a > tally.b ? "a" : tally.b > tally.a ? "b" : "draw" };
}

/** What a card is called on a head to head: the name its owner typed, or its archetype. */
export function cardLabel(card: Pick<ShareCardDraft, "name" | "archetype">): string {
  return card.name || card.archetype.name;
}

/** "4–2", the winner's lines first. */
export function tallyText(vs: Versus): string {
  const [high, low] = vs.tally.a >= vs.tally.b ? [vs.tally.a, vs.tally.b] : [vs.tally.b, vs.tally.a];
  return `${high}–${low}`;
}

/** "Sam takes it, 4–2." */
export function verdict(vs: Versus, a: Pick<ShareCardDraft, "name" | "archetype">, b: Pick<ShareCardDraft, "name" | "archetype">): string {
  if (vs.winner === "draw") return `A draw, ${tallyText(vs)}.`;
  return `${cardLabel(vs.winner === "a" ? a : b)} takes it, ${tallyText(vs)}.`;
}

const NAME_PATTERN = /^[\p{L}\p{M}\p{N} ._-]+$/u;

/**
 * The optional name on a card: letters, digits, spaces, dots, dashes and
 * underscores, at most `SHARE_NAME_MAX` characters. Empty means no name.
 */
export function cleanShareName(raw: string): { ok: true; name: string | null } | { ok: false } {
  const name = raw.replace(/\s+/g, " ").trim();
  if (name === "") return { ok: true, name: null };
  if ([...name].length > SHARE_NAME_MAX || !NAME_PATTERN.test(name)) return { ok: false };
  return { ok: true, name };
}

const CARD_ID = /^[A-Za-z0-9_-]{6,64}$/;

/** The card id in a pasted share link, challenge link, head-to-head link (the second card) or bare id. */
export function cardIdFromInput(input: string): string | null {
  const text = input.trim();
  if (CARD_ID.test(text)) return text;
  const path = text.replace(/^[a-z]+:\/\//i, "").split(/[?#]/)[0];
  const match = /\/(?:s|vs)\/([A-Za-z0-9_-]{6,64})(?:\/([A-Za-z0-9_-]{6,64}))?\/?$/.exec(path);
  if (!match || /^[a-z]+:/i.test(text) && !/^https?:\/\//i.test(text)) return null;
  return match[2] ?? match[1];
}
