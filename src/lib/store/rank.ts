import { RANK_BANDS, RANK_MIN_RECAPS, SCORE_IDS, type RecapRank, type ScoreId, type TraderCard } from "@/lib/contracts";

/**
 * Shared pieces of the rank store (docs/spec.md "Ranking", docs/adr/0007).
 * Rows are keyed by `rankKey`, an HMAC of the session id: the summary and
 * share-card tables hold the plain session id, so a plain hash could be
 * recomputed from them and joined. Without the secret it cannot.
 */

export type Scores = Record<ScoreId, number>;
export type Band = (typeof RANK_BANDS)[number];

const RANK_KEY_LABEL = "recap-rank-row:v1:";
const hmacKeys = new Map<string, Promise<CryptoKey>>();

function hmacKey(secret: string): Promise<CryptoKey> {
  let key = hmacKeys.get(secret);
  if (!key) {
    key = crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(RANK_KEY_LABEL + secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    hmacKeys.set(secret, key);
  }
  return key;
}

/** 64 hex characters. Stable for a session while `secret` stays the same. */
export async function rankKey(sessionId: string, secret: string): Promise<string> {
  const mac = await crypto.subtle.sign("HMAC", await hmacKey(secret), new TextEncoder().encode(sessionId));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The smallest band that `atOrAbove` of `of` recaps fits in, or null outside the top half. */
export function bandFor(atOrAbove: number, of: number): Band | null {
  // atOrAbove / of <= band / 100, kept in whole numbers.
  for (const band of RANK_BANDS) if (atOrAbove * 100 <= band * of) return band;
  return null;
}

/**
 * The score this person ranks best on. `atOrAbove[id]` counts recaps (this
 * one included) whose score on `id` is at or above theirs. Ties between
 * scores go to the higher score, then to `SCORE_IDS` order.
 */
export function pickStandout(scores: Scores, atOrAbove: Scores, of: number): RecapRank["standout"] {
  if (of < RANK_MIN_RECAPS) return null;
  let best: { score: ScoreId; topPct: Band } | null = null;
  for (const id of SCORE_IDS) {
    const band = bandFor(atOrAbove[id], of);
    if (band === null) continue;
    if (!best || band < best.topPct || (band === best.topPct && scores[id] > scores[best.score])) {
      best = { score: id, topPct: band };
    }
  }
  return best;
}

export function scoresFromCard(card: TraderCard): Scores {
  const out = Object.fromEntries(SCORE_IDS.map((id) => [id, 0])) as Scores;
  for (const line of card.lines) out[line.id] = line.score;
  return out;
}

/** Scores are integers 0 to 99 (validated by the contract); clamp anything else rather than store it. */
export function cleanScores(scores: Scores): Scores {
  return Object.fromEntries(
    SCORE_IDS.map((id) => [id, Math.min(99, Math.max(0, Math.round(Number(scores[id]) || 0)))]),
  ) as Scores;
}
