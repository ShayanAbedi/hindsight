import { SCORE_IDS, type RankStore, type RecapRank } from "@/lib/contracts";
import { sessionSecret } from "@/lib/session/seal";
import { cleanScores, pickStandout, rankKey, type Scores } from "./rank";

interface Row {
  number: number;
  scores: Scores;
  firstRecordedAt: number;
  lastRecordedAt: number;
}

/**
 * Default rank store when Supabase is not configured. Lives as long as the
 * server process. Numbering and counting happen in one synchronous block
 * after the key is hashed, so concurrent calls never share a number.
 */
export class MemoryRankStore implements RankStore {
  private rows = new Map<string, Row>();
  private lastNumber = 0;
  private readonly secret: () => string;
  private readonly now: () => number;

  constructor(opts: { secret?: string; now?: () => number } = {}) {
    this.secret = opts.secret ? () => opts.secret! : sessionSecret;
    this.now = opts.now ?? Date.now;
  }

  async record(sessionId: string, scores: Scores): Promise<RecapRank> {
    const key = await rankKey(sessionId, this.secret());
    const clean = cleanScores(scores);
    const now = this.now();
    const existing = this.rows.get(key);
    const row: Row = existing
      ? { ...existing, scores: clean, lastRecordedAt: now }
      : { number: ++this.lastNumber, scores: clean, firstRecordedAt: now, lastRecordedAt: now };
    this.rows.set(key, row);

    const atOrAbove = Object.fromEntries(SCORE_IDS.map((id) => [id, 0])) as Scores;
    for (const other of this.rows.values()) {
      for (const id of SCORE_IDS) if (other.scores[id] >= clean[id]) atOrAbove[id]++;
    }
    const of = this.rows.size;
    return { number: row.number, of, standout: pickStandout(clean, atOrAbove, of) };
  }

  async remove(sessionId: string): Promise<void> {
    this.rows.delete(await rankKey(sessionId, this.secret()));
  }
}
