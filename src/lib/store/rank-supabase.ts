import type { SupabaseClient } from "@supabase/supabase-js";
import type { RankStore, RecapRank } from "@/lib/contracts";
import { sessionSecret } from "@/lib/session/seal";
import { cleanScores, pickStandout, rankKey, type Scores } from "./rank";

/**
 * Supabase driver for `RankStore`. Numbering and counting run inside the
 * `record_recap_rank` SQL function, so a request reads back one row of
 * counts, never the table. Schema: supabase/migrations/20261129000000_recap_ranks.sql.
 */

export const RANK_TABLE = "recap_ranks";
export const RECORD_RANK_FN = "record_recap_rank";

export interface RecordRankRow {
  rank_number: number;
  recap_count: number;
  activity_at_or_above: number;
  nerve_at_or_above: number;
  patience_at_or_above: number;
  loyalty_at_or_above: number;
  range_at_or_above: number;
  income_at_or_above: number;
}

export class SupabaseRankStore implements RankStore {
  private readonly secret: () => string;

  constructor(
    private readonly db: SupabaseClient,
    opts: { secret?: string } = {},
  ) {
    this.secret = opts.secret ? () => opts.secret! : sessionSecret;
  }

  async record(sessionId: string, scores: Scores): Promise<RecapRank> {
    const clean = cleanScores(scores);
    const { data, error } = await this.db.rpc(RECORD_RANK_FN, {
      p_key: await rankKey(sessionId, this.secret()),
      p_activity: clean.activity,
      p_nerve: clean.nerve,
      p_patience: clean.patience,
      p_loyalty: clean.loyalty,
      p_range: clean.range,
      p_income: clean.income,
    });
    if (error) throw new Error(`rank record failed: ${error.message}`);
    const row = (Array.isArray(data) ? data[0] : data) as RecordRankRow | undefined;
    if (!row) throw new Error("rank record failed: no row returned");

    const of = Number(row.recap_count);
    const atOrAbove: Scores = {
      activity: Number(row.activity_at_or_above),
      nerve: Number(row.nerve_at_or_above),
      patience: Number(row.patience_at_or_above),
      loyalty: Number(row.loyalty_at_or_above),
      range: Number(row.range_at_or_above),
      income: Number(row.income_at_or_above),
    };
    return { number: Number(row.rank_number), of, standout: pickStandout(clean, atOrAbove, of) };
  }

  async remove(sessionId: string): Promise<void> {
    const { error } = await this.db.from(RANK_TABLE).delete().eq("rank_key", await rankKey(sessionId, this.secret()));
    if (error) throw new Error(`rank remove failed: ${error.message}`);
  }
}
