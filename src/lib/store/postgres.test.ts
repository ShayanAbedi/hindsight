import { describe, expect, it } from "vitest";
import { SAMPLE_TRADER, STORY_HOLDER } from "@/lib/contracts/fixtures";
import type { ShareCardDraft } from "@/lib/contracts";
import { PostgresStore } from "./postgres";
import { SCHEMA_SQL, testDb } from "./testdb";

const WEEK = 7 * 24 * 3600 * 1000;
const T0 = Date.parse("2026-12-02T12:00:00.000Z");

const draft: ShareCardDraft = {
  mode: "trades",
  archetype: SAMPLE_TRADER.archetype,
  roast: "r",
  coverageLabel: null,
  trades: 1,
  tickers: ["NVDA"],
  busiestMonth: 0,
  monthlyTrades: null,
  positions: null,
  dollars: null,
};

async function setup() {
  const { sql, db } = await testDb();
  let now = T0;
  const store = new PostgresStore(sql, () => now);
  return { store, sql, db, at: (t: number) => (now = t) };
}

describe("postgres store", () => {
  it("gives back the summary it was given", async () => {
    const { store } = await setup();
    expect(await store.getSummary("s")).toBeNull();
    await store.putSummary("s", SAMPLE_TRADER);
    expect(await store.getSummary("s")).toEqual(SAMPLE_TRADER);
  });

  it("expires a summary after seven days, on read", async () => {
    const { store, at } = await setup();
    await store.putSummary("s", SAMPLE_TRADER);
    at(T0 + WEEK - 1);
    expect(await store.getSummary("s")).toEqual(SAMPLE_TRADER);
    at(T0 + WEEK);
    expect(await store.getSummary("s")).toBeNull();
  });

  it("replaces a session's summary and starts its week again", async () => {
    const { store, at } = await setup();
    await store.putSummary("s", SAMPLE_TRADER);
    at(T0 + WEEK - 1);
    await store.putSummary("s", STORY_HOLDER);
    at(T0 + WEEK + 1000);
    expect(await store.getSummary("s")).toEqual(STORY_HOLDER);
  });

  it("clears other sessions' expired summaries when one is written, so no scheduled job is needed", async () => {
    const { store, sql, at } = await setup();
    await store.putSummary("old", SAMPLE_TRADER);
    await store.putSummary("fresh", SAMPLE_TRADER);
    at(T0 + WEEK);
    await store.putSummary("fresh", SAMPLE_TRADER);
    await store.putSummary("new", SAMPLE_TRADER);
    const left = await sql("select session_id from recap_summaries order by session_id");
    expect(left.map((r) => r.session_id)).toEqual(["fresh", "new"]);
  });

  it("keeps one share card per session with a stable id", async () => {
    const { store, at } = await setup();
    const a = await store.upsertShareCard("s", draft);
    expect(a.id).toMatch(/^[0-9a-f]{12}$/);
    expect(a.createdAt).toBe("2026-12-02T12:00:00.000Z");
    expect(a.updatedAt).toBe(a.createdAt);
    at(T0 + 5000);
    const b = await store.upsertShareCard("s", { ...draft, roast: "r2" });
    expect(b.id).toBe(a.id);
    expect(b.roast).toBe("r2");
    expect(b.createdAt).toBe(a.createdAt);
    expect(b.updatedAt).toBe("2026-12-02T12:00:05.000Z");
    expect(await store.getShareCard(a.id)).toEqual(b);
    expect(await store.getShareCardForSession("s")).toEqual(b);
  });

  it("gives each session its own card", async () => {
    const { store } = await setup();
    const a = await store.upsertShareCard("s1", draft);
    const b = await store.upsertShareCard("s2", { ...draft, roast: "other" });
    expect(b.id).not.toBe(a.id);
    expect((await store.getShareCard(a.id))?.roast).toBe("r");
    expect(await store.getShareCard("000000000000")).toBeNull();
    expect(await store.getShareCardForSession("nobody")).toBeNull();
  });

  it("deletes both on delete-my-data, and nobody else's", async () => {
    const { store } = await setup();
    await store.putSummary("s", SAMPLE_TRADER);
    await store.putSummary("other", SAMPLE_TRADER);
    const card = await store.upsertShareCard("s", draft);
    const kept = await store.upsertShareCard("other", draft);
    await store.deleteSession("s");
    expect(await store.getSummary("s")).toBeNull();
    expect(await store.getShareCard(card.id)).toBeNull();
    expect(await store.getSummary("other")).toEqual(SAMPLE_TRADER);
    expect(await store.getShareCard(kept.id)).not.toBeNull();
  });

  it("says which call failed when the database refuses", async () => {
    const store = new PostgresStore(async () => {
      throw new Error("connection refused");
    });
    await expect(store.getSummary("s")).rejects.toThrow("store getSummary failed: connection refused");
  });

  it("has a schema that can be run twice", async () => {
    const { db } = await setup();
    await expect(db.exec(SCHEMA_SQL)).resolves.toBeDefined();
  });
});
