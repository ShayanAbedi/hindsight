import { describe, expect, it } from "vitest";
import { SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import type { ShareCardDraft } from "@/lib/contracts";
import { MemoryStore } from "./memory";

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

describe("memory store", () => {
  it("expires a summary after seven days, on read", async () => {
    let now = 0;
    const store = new MemoryStore(() => now);
    await store.putSummary("s", SAMPLE_TRADER);
    now = 7 * 24 * 3600 * 1000 - 1;
    expect(await store.getSummary("s")).toEqual(SAMPLE_TRADER);
    now += 1;
    expect(await store.getSummary("s")).toBeNull();
  });

  it("keeps one share card per session with a stable id", async () => {
    const store = new MemoryStore();
    const a = await store.upsertShareCard("s", draft);
    const b = await store.upsertShareCard("s", { ...draft, roast: "r2" });
    expect(b.id).toBe(a.id);
    expect(b.roast).toBe("r2");
    expect(await store.getShareCard(a.id)).toEqual(b);
  });

  it("deletes both on delete-my-data", async () => {
    const store = new MemoryStore();
    await store.putSummary("s", SAMPLE_TRADER);
    const card = await store.upsertShareCard("s", draft);
    await store.deleteSession("s");
    expect(await store.getSummary("s")).toBeNull();
    expect(await store.getShareCard(card.id)).toBeNull();
  });
});
