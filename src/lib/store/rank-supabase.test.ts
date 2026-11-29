import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { rankKey } from "./rank";
import { RANK_TABLE, RECORD_RANK_FN, SupabaseRankStore, type RecordRankRow } from "./rank-supabase";

const SECRET = "s".repeat(40);
const SCORES = { activity: 12, nerve: 91, patience: 40, loyalty: 99.6, range: -3, income: 0 };

function fakeDb(row: RecordRankRow | null, error: { message: string } | null = null) {
  const eq = vi.fn(async () => ({ error: null }));
  const db = {
    rpc: vi.fn(async () => ({ data: row ? [row] : [], error })),
    from: vi.fn(() => ({ delete: () => ({ eq }) })),
  };
  return { db, eq, client: db as unknown as SupabaseClient };
}

describe("SupabaseRankStore", () => {
  it("sends the hashed key and clean scores to the SQL function and reads back counts only", async () => {
    const { db, client } = fakeDb({
      rank_number: 7,
      recap_count: 200,
      activity_at_or_above: 150,
      nerve_at_or_above: 3,
      patience_at_or_above: 90,
      loyalty_at_or_above: 2,
      range_at_or_above: 200,
      income_at_or_above: 200,
    });
    const rank = await new SupabaseRankStore(client, { secret: SECRET }).record("sid-1", SCORES);

    expect(db.rpc).toHaveBeenCalledWith(RECORD_RANK_FN, {
      p_key: await rankKey("sid-1", SECRET),
      p_activity: 12,
      p_nerve: 91,
      p_patience: 40,
      p_loyalty: 99,
      p_range: 0,
      p_income: 0,
    });
    expect(JSON.stringify(db.rpc.mock.calls)).not.toContain("sid-1");
    // loyalty 2/200 = 1% beats nerve 3/200 = 1.5% (band 5).
    expect(rank).toEqual({ number: 7, of: 200, standout: { score: "loyalty", topPct: 1 } });
  });

  it("throws on a database error so the build job can leave rank null", async () => {
    const { client } = fakeDb(null, { message: "boom" });
    await expect(new SupabaseRankStore(client, { secret: SECRET }).record("s", SCORES)).rejects.toThrow("boom");
  });

  it("removes by hashed key", async () => {
    const { db, eq, client } = fakeDb(null);
    await new SupabaseRankStore(client, { secret: SECRET }).remove("sid-1");
    expect(db.from).toHaveBeenCalledWith(RANK_TABLE);
    expect(eq).toHaveBeenCalledWith("rank_key", await rankKey("sid-1", SECRET));
  });
});
