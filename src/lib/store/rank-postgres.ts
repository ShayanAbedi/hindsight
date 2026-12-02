import type { RankStore, RecapRank } from "@/lib/contracts";
import { sessionSecret } from "@/lib/session/seal";
import type { Sql } from "./postgres";
import { cleanScores, pickStandout, rankKey, type Scores } from "./rank";

/**
 * Plain-Postgres driver for `RankStore`, used with Neon. Numbering and
 * counting run inside the `record_recap_rank` SQL function, so a request
 * reads back one row of counts, never the table. Schema: neon/schema.sql.
 */
export class PostgresRankStore implements RankStore {
  private readonly secret: () => string;

  constructor(
    private readonly sql: Sql,
    opts: { secret?: string } = {},
  ) {
    this.secret = opts.secret ? () => opts.secret! : sessionSecret;
  }

  async record(sessionId: string, scores: Scores): Promise<RecapRank> {
    const clean = cleanScores(scores);
    let row: Record<string, unknown> | undefined;
    try {
      [row] = await this.sql(
        "select * from public.record_recap_rank($1, $2::integer, $3::integer, $4::integer, $5::integer, $6::integer, $7::integer)",
        [await rankKey(sessionId, this.secret()), clean.activity, clean.nerve, clean.patience, clean.loyalty, clean.range, clean.income],
      );
    } catch (err) {
      throw new Error(`rank record failed: ${err instanceof Error ? err.message : "unknown error"}`);
    }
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
    try {
      await this.sql("delete from public.recap_ranks where rank_key = $1", [await rankKey(sessionId, this.secret())]);
    } catch (err) {
      throw new Error(`rank remove failed: ${err instanceof Error ? err.message : "unknown error"}`);
    }
  }
}
