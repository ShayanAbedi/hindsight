import { describe, expect, it, vi } from "vitest";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import type { RecapInput, RecapStats } from "@/lib/contracts";
import type { SessionData } from "@/lib/session/types";
import { SignedOutError } from "@/lib/session/tokens";
import type { SnapTradeApi } from "@/lib/snaptrade/client";
import { RateLimitedError, SnapTradeHttpError } from "@/lib/snaptrade/http";
import type { RawAccount, RawActivity } from "@/lib/snaptrade/types";
import { MemoryStore } from "@/lib/store/memory";
import { MemoryRankStore } from "@/lib/store/rank-memory";
import { advanceBuild, CHECK_INTERVAL_MS, RANK_TIMEOUT_MS, resetBuild, WAIT_CAP_MS, type BuildDeps } from "./build";

const T0 = Date.parse("2026-11-28T17:00:00Z");

const { roast: _r1, ...TRADER_STATS } = SAMPLE_TRADER;
const { roast: _r2, ...HOLDER_STATS } = SAMPLE_HOLDER;
void _r1;
void _r2;

const ONE_TRADE: RawActivity = {
  transaction_id: "t1",
  type: "BUY",
  date: "2026-03-02T15:00:00Z",
  instrument: { kind: "stock", symbol: "NVDA" },
  priced_in: { kind: "cash", code: "USD" },
  amount: "-100",
  price: "100",
  units: "1",
  fee: "0",
};

function acct(id: string, synced: boolean, paper = false): RawAccount {
  return { kind: "investment", id, is_paper: paper, sync_status: { transactions: { initial_sync_completed: synced } } };
}

function setup(initial: RawAccount[]) {
  let clock = T0;
  let accounts = initial;
  const api = {
    listAccounts: vi.fn(async () => accounts),
    getPositions: vi.fn(async () => []),
    getTransactions: vi.fn(async () => [ONE_TRADE]),
  } satisfies SnapTradeApi;
  const store = new MemoryStore(() => clock);
  const ranks = new MemoryRankStore({ secret: "r".repeat(40), now: () => clock });
  const computeRecap = vi.fn((input: RecapInput): RecapStats =>
    input.transactions.length > 0 ? TRADER_STATS : HOLDER_STATS,
  );
  const deps: BuildDeps = {
    api,
    store,
    ranks,
    computeRecap,
    generateRoast: vi.fn(async (stats: RecapStats) => ({ text: `roast for ${stats.archetype.id}`, source: "template" as const })),
    track: vi.fn(async () => undefined),
    quiz: null,
    now: () => clock,
    log: () => undefined,
  };
  let session: SessionData = {
    v: 1,
    sid: "sid-1",
    createdAt: T0,
    tokens: { accessToken: "at", refreshToken: "rt", expiresAt: T0 + 3_600_000, scope: "read" },
    build: { phase: "new" },
    realAccountTracked: false,
  };
  return {
    api,
    store,
    ranks,
    deps,
    get session() {
      return session;
    },
    set session(s: SessionData) {
      session = s;
    },
    setAccounts: (a: RawAccount[]) => (accounts = a),
    tick: (ms: number) => (clock += ms),
    async poll() {
      const step = await advanceBuild(session, deps);
      if (step.session) session = step.session;
      return step;
    },
  };
}

describe("recap build", () => {
  it("builds straight away when the sync flag is already true", async () => {
    const t = setup([acct("a", true)]);
    const step = await t.poll();
    expect(step.response.state).toBe("ready");
    expect(t.session.build.phase).toBe("done");
    expect(t.api.getTransactions).toHaveBeenCalledTimes(1);
    const stored = await t.store.getSummary("sid-1");
    expect(stored?.roast.text).toBe("roast for knife-catcher");
    expect(stored?.status).toBe("complete");
  });

  it("serves the stored summary without calling SnapTrade once done", async () => {
    const t = setup([acct("a", true)]);
    await t.poll();
    t.api.listAccounts.mockClear();
    const step = await t.poll();
    expect(step.response.state).toBe("ready");
    expect(t.api.listAccounts).not.toHaveBeenCalled();
  });

  it("shows a holdings-first partial while waiting, then pulls history once when the flag flips", async () => {
    const t = setup([acct("a", false)]);

    const first = await t.poll();
    expect(first.response).toMatchObject({ state: "building", retryAfterMs: CHECK_INTERVAL_MS });
    if (first.response.state !== "building") throw new Error();
    expect(first.response.summary?.status).toBe("history-pending");
    expect(first.response.summary?.mode).toBe("holdings");
    expect(t.api.getTransactions).not.toHaveBeenCalled();
    expect(t.session.build).toEqual({ phase: "waiting", startedAt: T0, checkedAt: T0 });

    // A poll inside the 10-second interval makes no SnapTrade call.
    t.tick(4_000);
    t.api.listAccounts.mockClear();
    const early = await t.poll();
    expect(early.response).toMatchObject({ state: "building", retryAfterMs: 6_000 });
    expect(t.api.listAccounts).not.toHaveBeenCalled();

    // At 10 seconds the flag is checked; still false.
    t.tick(6_000);
    const check = await t.poll();
    expect(check.response.state).toBe("building");
    expect(t.api.listAccounts).toHaveBeenCalledTimes(1);
    expect(t.session.build).toEqual({ phase: "waiting", startedAt: T0, checkedAt: T0 + 10_000 });
    expect(t.api.getTransactions).not.toHaveBeenCalled();

    // It flips before the next check: one transactions pull, a complete summary.
    t.setAccounts([acct("a", true)]);
    t.tick(10_000);
    const done = await t.poll();
    expect(done.response.state).toBe("ready");
    if (done.response.state !== "ready") throw new Error();
    expect(done.response.summary.status).toBe("complete");
    expect(t.api.getTransactions).toHaveBeenCalledTimes(1);
    expect(t.session.build.phase).toBe("done");
  });

  it("pulls once at the 60-second cap and marks the summary history-pending", async () => {
    const t = setup([acct("a", false)]);
    await t.poll();
    for (let s = 10; s < 60; s += 10) {
      t.tick(10_000);
      expect((await t.poll()).response.state).toBe("building");
    }
    expect(t.api.getTransactions).not.toHaveBeenCalled();
    t.tick(10_000);
    const capped = await t.poll();
    expect(capped.response.state).toBe("ready");
    if (capped.response.state !== "ready") throw new Error();
    expect(capped.response.summary.status).toBe("history-pending");
    expect(t.api.getTransactions).toHaveBeenCalledTimes(1);
  });

  it("never asks the client to wait past the cap", async () => {
    const t = setup([acct("a", false)]);
    await t.poll();
    t.tick(WAIT_CAP_MS - 3_000);
    t.session = { ...t.session, build: { phase: "waiting", startedAt: T0, checkedAt: T0 + WAIT_CAP_MS - 5_000 } };
    const step = await t.poll();
    expect(step.response).toMatchObject({ state: "building", retryAfterMs: 3_000 });
  });

  it("finishes on the next visit when the person left during the wait", async () => {
    const t = setup([acct("a", false)]);
    await t.poll();
    t.tick(3 * 60 * 60 * 1000);
    t.setAccounts([acct("a", true)]);
    const step = await t.poll();
    expect(step.response.state).toBe("ready");
    if (step.response.state !== "ready") throw new Error();
    expect(step.response.summary.status).toBe("complete");
  });

  it("answers no-accounts for an empty grant and for paper only", async () => {
    const empty = setup([]);
    expect((await empty.poll()).response).toEqual({ state: "no-accounts", paperOnly: false });
    expect(empty.session.build.phase).toBe("new");

    const paper = setup([acct("p", true, true)]);
    expect((await paper.poll()).response).toEqual({ state: "no-accounts", paperOnly: true });
    expect(paper.api.getPositions).not.toHaveBeenCalled();
    expect(paper.deps.track).not.toHaveBeenCalled();
  });

  it("records real_account_present once per session", async () => {
    const t = setup([acct("a", true), acct("p", true, true)]);
    await t.poll();
    await t.poll();
    t.session = resetBuild(t.session);
    await t.poll();
    expect(t.deps.track).toHaveBeenCalledTimes(1);
    expect(t.deps.track).toHaveBeenCalledWith("real_account_present", { accounts: 1 });
    expect(t.session.realAccountTracked).toBe(true);
  });

  it("rebuild starts over and replaces the stored summary", async () => {
    const t = setup([acct("a", true)]);
    await t.poll();
    t.tick(1_000);
    t.session = resetBuild(t.session);
    const step = await t.poll();
    expect(step.response.state).toBe("ready");
    expect(t.api.listAccounts).toHaveBeenCalledTimes(2);
    expect(t.api.getTransactions).toHaveBeenCalledTimes(2);
  });

  it("builds again when the stored summary has expired", async () => {
    const t = setup([acct("a", true)]);
    await t.poll();
    t.tick(8 * 24 * 60 * 60 * 1000);
    const step = await t.poll();
    expect(step.response.state).toBe("ready");
    expect(t.api.getTransactions).toHaveBeenCalledTimes(2);
  });

  it("signs out on invalid_grant or a 401 that survives a refresh", async () => {
    const a = setup([acct("a", true)]);
    a.api.listAccounts.mockRejectedValueOnce(new SignedOutError("invalid_grant"));
    expect(await advanceBuild(a.session, a.deps)).toEqual({ response: { state: "unauthenticated" }, session: null });

    const b = setup([acct("a", true)]);
    b.api.listAccounts.mockRejectedValueOnce(new SnapTradeHttpError(401, "/accounts/all", null));
    expect((await advanceBuild(b.session, b.deps)).session).toBeNull();
  });

  it("keeps building (with the partial) when rate limited", async () => {
    const t = setup([acct("a", false)]);
    await t.poll();
    t.tick(10_000);
    t.api.listAccounts.mockRejectedValueOnce(new RateLimitedError(30_000));
    const step = await t.poll();
    expect(step.response).toMatchObject({ state: "building", retryAfterMs: 30_000 });
    if (step.response.state !== "building") throw new Error();
    expect(step.response.summary?.mode).toBe("holdings");
    expect(t.session.build.phase).toBe("waiting");
  });

  it("answers error and keeps the session on anything else", async () => {
    const t = setup([acct("a", true)]);
    t.api.listAccounts.mockRejectedValueOnce(new Error("boom"));
    const step = await advanceBuild(t.session, t.deps);
    expect(step.response.state).toBe("error");
    expect(step.session).toEqual(t.session);
  });

  it("passes the quiz through to the stats", async () => {
    const t = setup([acct("a", true)]);
    t.deps.quiz = { "nov5-selloff": "bought" };
    await t.poll();
    expect(vi.mocked(t.deps.computeRecap).mock.calls[0][0].quiz).toEqual({ "nov5-selloff": "bought" });
  });

  describe("rank", () => {
    it("records the final build's six scores and puts the rank on the summary", async () => {
      const t = setup([acct("a", true)]);
      await t.ranks.record("someone-else", { activity: 1, nerve: 1, patience: 1, loyalty: 1, range: 1, income: 1 });
      const record = vi.spyOn(t.ranks, "record");
      const step = await t.poll();
      if (step.response.state !== "ready") throw new Error();
      const expected = Object.fromEntries(TRADER_STATS.card!.lines.map((l) => [l.id, l.score]));
      expect(record).toHaveBeenCalledWith("sid-1", expected);
      expect(step.response.summary.rank).toEqual({ number: 2, of: 2, standout: null });
      expect((await t.store.getSummary("sid-1"))?.rank).toEqual({ number: 2, of: 2, standout: null });
    });

    it("never records the holdings-first partial", async () => {
      const t = setup([acct("a", false)]);
      const record = vi.spyOn(t.ranks, "record");
      const first = await t.poll();
      if (first.response.state !== "building") throw new Error();
      expect(first.response.summary?.rank).toBeNull();
      expect(record).not.toHaveBeenCalled();
      t.setAccounts([acct("a", true)]);
      t.tick(CHECK_INTERVAL_MS);
      const done = await t.poll();
      if (done.response.state !== "ready") throw new Error();
      expect(record).toHaveBeenCalledTimes(1);
      expect(done.response.summary.rank?.number).toBe(1);
    });

    it("leaves rank null without a card", async () => {
      const t = setup([acct("a", true)]);
      vi.mocked(t.deps.computeRecap).mockReturnValue({ ...TRADER_STATS, card: null });
      const record = vi.spyOn(t.ranks, "record");
      const step = await t.poll();
      if (step.response.state !== "ready") throw new Error();
      expect(step.response.summary.rank).toBeNull();
      expect(record).not.toHaveBeenCalled();
    });

    it("never fails the recap when the rank store fails", async () => {
      const t = setup([acct("a", true)]);
      const log = vi.fn();
      t.deps.log = log;
      vi.spyOn(t.ranks, "record").mockRejectedValue(new Error("db down"));
      const step = await t.poll();
      expect(step.response.state).toBe("ready");
      if (step.response.state !== "ready") throw new Error();
      expect(step.response.summary.rank).toBeNull();
      expect(log).toHaveBeenCalledWith("[recap] rank failed", expect.any(Error));
    });

    it("gives up on a rank store that hangs", async () => {
      vi.useFakeTimers();
      try {
        const t = setup([acct("a", true)]);
        t.deps.log = () => undefined;
        vi.spyOn(t.ranks, "record").mockReturnValue(new Promise(() => undefined));
        const pending = t.poll();
        await vi.advanceTimersByTimeAsync(RANK_TIMEOUT_MS);
        const step = await pending;
        if (step.response.state !== "ready") throw new Error();
        expect(step.response.summary.rank).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it("keeps the person's number on a rebuild", async () => {
      const t = setup([acct("a", true)]);
      const first = await t.poll();
      await t.ranks.record("later-arrival", { activity: 1, nerve: 1, patience: 1, loyalty: 1, range: 1, income: 1 });
      t.session = resetBuild(t.session);
      const again = await t.poll();
      if (first.response.state !== "ready" || again.response.state !== "ready") throw new Error();
      expect(first.response.summary.rank?.number).toBe(1);
      expect(again.response.summary.rank).toMatchObject({ number: 1, of: 2 });
    });
  });
});
