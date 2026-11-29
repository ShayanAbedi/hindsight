import { describe, expect, it } from "vitest";
import { RANK_MIN_RECAPS, SCORE_IDS, type ScoreId } from "@/lib/contracts";
import { bandFor, pickStandout, rankKey, scoresFromCard } from "./rank";
import { MemoryRankStore } from "./rank-memory";

const SECRET = "x".repeat(40);

function scores(partial: Partial<Record<ScoreId, number>> = {}, fill = 50): Record<ScoreId, number> {
  return Object.fromEntries(SCORE_IDS.map((id) => [id, partial[id] ?? fill])) as Record<ScoreId, number>;
}

/** A store with `n` other recaps already recorded, each made by `make(i)`. */
async function storeWith(n: number, make: (i: number) => Record<ScoreId, number>) {
  let clock = Date.parse("2026-12-01T00:00:00Z");
  const store = new MemoryRankStore({ secret: SECRET, now: () => clock++ });
  for (let i = 0; i < n; i++) await store.record(`other-${i}`, make(i));
  return store;
}

describe("rankKey", () => {
  it("is a keyed one-way hash: stable, not the session id, and different under another secret", async () => {
    const a = await rankKey("sid-1", SECRET);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toContain("sid-1");
    expect(await rankKey("sid-1", SECRET)).toBe(a);
    expect(await rankKey("sid-2", SECRET)).not.toBe(a);
    expect(await rankKey("sid-1", "y".repeat(40))).not.toBe(a);
  });
});

describe("bandFor", () => {
  it("takes the smallest band the share fits in, using whole-number arithmetic", () => {
    expect(bandFor(1, 100)).toBe(1);
    expect(bandFor(2, 100)).toBe(5);
    expect(bandFor(5, 100)).toBe(5); // 5/100*100 is 5.000000000000001 in floating point
    expect(bandFor(6, 100)).toBe(10);
    expect(bandFor(25, 100)).toBe(25);
    expect(bandFor(50, 100)).toBe(50);
    expect(bandFor(51, 100)).toBeNull();
    expect(bandFor(1, 50)).toBe(5); // 2%
    expect(bandFor(25, 50)).toBe(50);
    expect(bandFor(26, 50)).toBeNull();
  });
});

describe("pickStandout", () => {
  it("is null below the minimum", () => {
    expect(pickStandout(scores(), scores({}, 1), RANK_MIN_RECAPS - 1)).toBeNull();
  });

  it("picks the best band, then the higher score, then SCORE_IDS order", () => {
    const of = 100;
    // nerve and range both top 5%; range has the higher score.
    expect(
      pickStandout(scores({ nerve: 70, range: 80 }), scores({ nerve: 4, range: 5 }, 90), of),
    ).toEqual({ score: "range", topPct: 5 });
    // Same band, same score: SCORE_IDS order (activity before income).
    expect(
      pickStandout(scores({ activity: 60, income: 60 }), scores({ activity: 9, income: 9 }, 90), of),
    ).toEqual({ score: "activity", topPct: 10 });
    // A better band beats a higher score.
    expect(
      pickStandout(scores({ patience: 20, loyalty: 99 }), scores({ patience: 1, loyalty: 3 }, 90), of),
    ).toEqual({ score: "patience", topPct: 1 });
  });

  it("is null when the best is outside the top half", () => {
    expect(pickStandout(scores(), scores({}, 51), 100)).toBeNull();
  });
});

describe("scoresFromCard", () => {
  it("reads the six lines into a record", () => {
    const card = { lines: SCORE_IDS.map((id, i) => ({ id, score: i * 10, note: "", slide: "opener" as const })) };
    expect(scoresFromCard(card)).toEqual({ activity: 0, nerve: 10, patience: 20, loyalty: 30, range: 40, income: 50 });
  });
});

describe("MemoryRankStore", () => {
  it("numbers recaps in order of arrival and keeps the number on later calls", async () => {
    const store = new MemoryRankStore({ secret: SECRET });
    const a = await store.record("a", scores());
    const b = await store.record("b", scores());
    expect([a.number, a.of, b.number, b.of]).toEqual([1, 1, 2, 2]);
    const again = await store.record("a", scores({ nerve: 99 }));
    expect([again.number, again.of]).toEqual([1, 2]);
  });

  it("never gives two recaps arriving together the same number", async () => {
    const store = new MemoryRankStore({ secret: SECRET });
    const ranks = await Promise.all(Array.from({ length: 40 }, (_, i) => store.record(`s${i}`, scores())));
    expect(new Set(ranks.map((r) => r.number)).size).toBe(40);
    expect(Math.max(...ranks.map((r) => r.number))).toBe(40);
  });

  it("is unranked one short of the minimum and ranked exactly at it", async () => {
    const store = await storeWith(RANK_MIN_RECAPS - 2, () => scores({}, 10));
    const short = await store.record("me", scores({ nerve: 90 }, 10));
    expect(short).toEqual({ number: RANK_MIN_RECAPS - 1, of: RANK_MIN_RECAPS - 1, standout: null });
    const at = await store.record("me-too", scores({}, 10));
    expect(at.of).toBe(RANK_MIN_RECAPS);
    // Re-recording "me" at the minimum: alone at the top of nerve, 1 of 50 = 2%.
    expect(await store.record("me", scores({ nerve: 90 }, 10))).toEqual({
      number: RANK_MIN_RECAPS - 1,
      of: RANK_MIN_RECAPS,
      standout: { score: "nerve", topPct: 5 },
    });
  });

  it("ranks nobody when everyone is equal", async () => {
    const store = await storeWith(99, () => scores({}, 42));
    expect((await store.record("me", scores({}, 42))).standout).toBeNull();
  });

  it("puts the single best in the top 1% of a hundred", async () => {
    const store = await storeWith(99, (i) => scores({ income: i % 90 }, 30));
    expect((await store.record("me", scores({ income: 99 }, 0))).standout).toEqual({ score: "income", topPct: 1 });
  });

  it("gives the median person the top 50%, and one below it nothing", async () => {
    // Others score 0..49 and 51..99 on every line. At 50: 49 above plus the person = 50 of 100.
    const store = await storeWith(99, (i) => scores({}, i < 50 ? i : i + 1));
    expect((await store.record("me", scores({}, 50))).standout).toEqual({ score: "activity", topPct: 50 });
    // At 49: 49 above, one equal, plus the person = 51 of 100.
    const store2 = await storeWith(99, (i) => scores({}, i < 50 ? i : i + 1));
    expect((await store2.record("me", scores({}, 49))).standout).toBeNull();
  });

  it("handles thousands of recaps", async () => {
    const store = await storeWith(4999, (i) => scores({ range: i % 99, nerve: (i * 7) % 99 }, i % 50));
    const me = await store.record("me", scores({ range: 98, nerve: 10 }, 0));
    expect(me.of).toBe(5000);
    expect(me.number).toBe(5000);
    // range 98: 50 of the others score 98 (i % 99 === 98), plus me: 51/5000 ≈ 1.02% -> 5.
    expect(me.standout).toEqual({ score: "range", topPct: 5 });
  });

  it("removes a session's row", async () => {
    const store = new MemoryRankStore({ secret: SECRET });
    await store.record("a", scores());
    await store.record("b", scores());
    await store.remove("a");
    expect((await store.record("b", scores())).of).toBe(1);
    // A new recap after a removal still gets a fresh number.
    expect((await store.record("c", scores())).number).toBe(3);
  });
});
