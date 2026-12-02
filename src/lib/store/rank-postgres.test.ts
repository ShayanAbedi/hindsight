import { describe, expect, it } from "vitest";
import { RANK_MIN_RECAPS } from "@/lib/contracts";
import { rankKey } from "./rank";
import { PostgresRankStore } from "./rank-postgres";
import { testDb } from "./testdb";

const SECRET = "s".repeat(40);
const flat = (n: number) => ({ activity: n, nerve: n, patience: n, loyalty: n, range: n, income: n });

async function setup() {
  const { sql } = await testDb();
  return { sql, ranks: new PostgresRankStore(sql, { secret: SECRET }) };
}

describe("postgres rank store", () => {
  it("numbers recaps in order of arrival and counts them", async () => {
    const { ranks } = await setup();
    expect(await ranks.record("a", flat(10))).toEqual({ number: 1, of: 1, standout: null });
    expect(await ranks.record("b", flat(20))).toEqual({ number: 2, of: 2, standout: null });
    expect(await ranks.record("c", flat(30))).toEqual({ number: 3, of: 3, standout: null });
  });

  it("keeps a session's number when it records again, and replaces its scores", async () => {
    const { ranks, sql } = await setup();
    await ranks.record("a", flat(10));
    await ranks.record("b", flat(20));
    expect(await ranks.record("a", flat(55))).toMatchObject({ number: 1, of: 2 });
    const [row] = await sql("select nerve from recap_ranks where number = 1");
    expect(row.nerve).toBe(55);
  });

  it("never hands a removed row's number out again", async () => {
    const { ranks } = await setup();
    await ranks.record("a", flat(10));
    await ranks.record("b", flat(20));
    await ranks.remove("b");
    expect(await ranks.record("c", flat(30))).toMatchObject({ number: 3, of: 2 });
    await ranks.remove("nobody");
  });

  it("stores a hashed key and clean scores, never the session id", async () => {
    const { ranks, sql } = await setup();
    await ranks.record("sid-1", { activity: 12, nerve: 91, patience: 40, loyalty: 99.6, range: -3, income: 0 });
    const rows = await sql("select rank_key, activity, nerve, patience, loyalty, range, income from recap_ranks");
    expect(rows).toEqual([{ rank_key: await rankKey("sid-1", SECRET), activity: 12, nerve: 91, patience: 40, loyalty: 99, range: 0, income: 0 }]);
    expect(JSON.stringify(rows)).not.toContain("sid-1");
  });

  it("names the score a person ranks best on once there are enough recaps", async () => {
    const { ranks } = await setup();
    for (let i = 0; i < RANK_MIN_RECAPS - 1; i++) await ranks.record(`s${i}`, flat(i));
    // The 50th recap: top on nerve (1 of 50 at or above it, the top 5%), middling on the rest.
    const rank = await ranks.record("me", { ...flat(20), nerve: 99 });
    expect(rank).toEqual({ number: RANK_MIN_RECAPS, of: RANK_MIN_RECAPS, standout: { score: "nerve", topPct: 5 } });
  });

  it("throws on a database error so the build job can leave rank null", async () => {
    const ranks = new PostgresRankStore(
      async () => {
        throw new Error("boom");
      },
      { secret: SECRET },
    );
    await expect(ranks.record("s", flat(1))).rejects.toThrow("rank record failed: boom");
    await expect(ranks.remove("s")).rejects.toThrow("rank remove failed: boom");
  });
});
