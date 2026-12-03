import { describe, expect, it, vi } from "vitest";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import type { RecapInput, RecapStats } from "@/lib/contracts";
import type { SessionData } from "@/lib/session/types";
import { SignedOutError } from "@/lib/session/tokens";
import type { SnapTradeApi } from "@/lib/snaptrade/client";
import { RateLimitedError, SnapTradeHttpError } from "@/lib/snaptrade/http";
import type { RawAccount, RawActivity } from "@/lib/snaptrade/types";
import { MemoryStore } from "@/lib/store/memory";
import { computeRecap as realComputeRecap } from "@/lib/stats";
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

/** Nothing has arrived from the brokerage yet: the case the build waits on. */
const NOTHING_YET = { transactions: [] as RawActivity[] };

function setup(initial: RawAccount[], opts: { transactions?: RawActivity[] } = {}) {
  let clock = T0;
  let accounts = initial;
  let transactions = opts.transactions ?? [ONE_TRADE];
  const api = {
    listAccounts: vi.fn(async () => accounts),
    getPositions: vi.fn(async () => []),
    getTransactions: vi.fn(async (accountId: string) => {
      void accountId;
      return transactions;
    }),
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
    setTransactions: (t: RawActivity[]) => (transactions = t),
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

  it("stores a holdings-first partial while nothing has arrived, then pulls history when the flag flips", async () => {
    const t = setup([acct("a", false)], NOTHING_YET);

    const first = await t.poll();
    expect(first.response).toMatchObject({ state: "building", retryAfterMs: CHECK_INTERVAL_MS });
    if (first.response.state !== "building") throw new Error();
    expect(first.response.summary?.status).toBe("history-pending");
    expect(first.response.summary?.mode).toBe("holdings");
    // One look at the history as it stands: nothing there yet, so the build waits.
    expect(t.api.getTransactions).toHaveBeenCalledTimes(1);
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
    expect(t.api.getTransactions).toHaveBeenCalledTimes(1);

    // It flips before the next check: one more transactions pull, a complete summary.
    t.setAccounts([acct("a", true)]);
    t.setTransactions([ONE_TRADE]);
    t.tick(10_000);
    const done = await t.poll();
    expect(done.response.state).toBe("ready");
    if (done.response.state !== "ready") throw new Error();
    expect(done.response.summary.status).toBe("complete");
    expect(done.response.summary.mode).toBe("trades");
    expect(t.api.getTransactions).toHaveBeenCalledTimes(2);
    expect(t.session.build.phase).toBe("done");
  });

  it("pulls again at the 60-second cap and marks the summary history-pending", async () => {
    const t = setup([acct("a", false)], NOTHING_YET);
    await t.poll();
    for (let s = 10; s < 60; s += 10) {
      t.tick(10_000);
      expect((await t.poll()).response.state).toBe("building");
    }
    expect(t.api.getTransactions).toHaveBeenCalledTimes(1);
    t.tick(10_000);
    const capped = await t.poll();
    expect(capped.response.state).toBe("ready");
    if (capped.response.state !== "ready") throw new Error();
    expect(capped.response.summary.status).toBe("history-pending");
    expect(t.api.getTransactions).toHaveBeenCalledTimes(2);
  });

  it("never asks the client to wait past the cap", async () => {
    const t = setup([acct("a", false)], NOTHING_YET);
    await t.poll();
    t.tick(WAIT_CAP_MS - 3_000);
    t.session = { ...t.session, build: { phase: "waiting", startedAt: T0, checkedAt: T0 + WAIT_CAP_MS - 5_000 } };
    const step = await t.poll();
    expect(step.response).toMatchObject({ state: "building", retryAfterMs: 3_000 });
  });

  it("finishes on the next visit when the person left during the wait", async () => {
    const t = setup([acct("a", false)], NOTHING_YET);
    await t.poll();
    t.tick(3 * 60 * 60 * 1000);
    t.setAccounts([acct("a", true)]);
    const step = await t.poll();
    expect(step.response.state).toBe("ready");
    if (step.response.state !== "ready") throw new Error();
    expect(step.response.summary.status).toBe("complete");
  });

  describe("when there is nothing to wait for", () => {
    const unreported = (id: string): RawAccount => ({ kind: "investment", id, is_paper: false });

    it("builds straight away when the brokerage reports no history sync at all", async () => {
      for (const account of [unreported("a"), { ...unreported("a"), sync_status: null }, { ...unreported("a"), sync_status: { transactions: null } }, { ...unreported("a"), sync_status: { transactions: {} } }]) {
        const t = setup([account], NOTHING_YET);
        const step = await t.poll();
        expect(step.response.state).toBe("ready");
        expect(t.session.build.phase).toBe("done");
        expect(t.api.listAccounts).toHaveBeenCalledTimes(1);
      }
    });

    it("builds straight away when a sync has finished before, whatever the flag says", async () => {
      const account: RawAccount = {
        kind: "investment",
        id: "a",
        sync_status: { transactions: { initial_sync_completed: false, last_successful_sync: "2026-11-30" } },
      };
      const t = setup([account], NOTHING_YET);
      expect((await t.poll()).response.state).toBe("ready");
    });

    it("builds straight away, marked history-pending, when a syncing account already has history", async () => {
      const t = setup([acct("a", false)]);
      const step = await t.poll();
      expect(step.response.state).toBe("ready");
      if (step.response.state !== "ready") throw new Error();
      expect(step.response.summary.status).toBe("history-pending");
      expect(step.response.summary.mode).toBe("trades");
      expect(step.response.summary.rank?.number).toBe(1);
      expect(t.session.build.phase).toBe("done");
      // The one pull that found the history is the one the recap is built from.
      expect(t.api.getTransactions).toHaveBeenCalledTimes(1);
      expect(t.api.getPositions).toHaveBeenCalledTimes(1);
    });

    it("does not hold the recap for a silent account when another account has delivered", async () => {
      const t = setup([acct("a", true), acct("b", false)]);
      t.api.getTransactions.mockImplementation(async (id: string) => (id === "a" ? [ONE_TRADE] : []));
      const step = await t.poll();
      expect(step.response.state).toBe("ready");
      if (step.response.state !== "ready") throw new Error();
      expect(step.response.summary.status).toBe("complete");
      expect(t.session.build.phase).toBe("done");
      expect(t.api.getTransactions).toHaveBeenCalledTimes(2);
      // The silent account is handed to the stats marked silent, so the recap names it without treating its history as missing.
      const input = vi.mocked(t.deps.computeRecap).mock.calls.at(-1)![0];
      expect(input.accounts.map((x) => [x.id, !!x.historySilent, x.initialSyncCompleted])).toEqual([["a", false, true], ["b", true, true]]);
    });

    it("says so on the real recap: one account left out, nothing pending", async () => {
      const t = setup([acct("a", true), acct("b", false)]);
      t.api.getTransactions.mockImplementation(async (id: string) => (id === "a" ? [ONE_TRADE] : []));
      t.deps.computeRecap = realComputeRecap;
      const step = await t.poll();
      if (step.response.state !== "ready") throw new Error();
      expect(step.response.summary.status).toBe("complete");
      expect(step.response.summary.notices.accountsWithoutHistory).toBe(1);
    });

    it("leaves a silent account out but stays history-pending while another syncing account has only part of its history", async () => {
      const t = setup([acct("a", false), acct("b", false)]);
      t.api.getTransactions.mockImplementation(async (id: string) => (id === "a" ? [ONE_TRADE] : []));
      const step = await t.poll();
      if (step.response.state !== "ready") throw new Error();
      expect(step.response.summary.status).toBe("history-pending");
      const input = vi.mocked(t.deps.computeRecap).mock.calls.at(-1)![0];
      expect(input.accounts.map((x) => [x.id, !!x.historySilent, x.initialSyncCompleted])).toEqual([["a", false, false], ["b", true, true]]);
    });

    it("waits when every account is silent: a brokerage connected moments ago", async () => {
      const t = setup([acct("a", false), acct("b", false)], NOTHING_YET);
      expect((await t.poll()).response.state).toBe("building");
      expect(t.session.build.phase).toBe("waiting");
      // Still silent at the cap: built as it stands and marked pending, with nothing written off as left out.
      t.tick(WAIT_CAP_MS);
      const capped = await t.poll();
      if (capped.response.state !== "ready") throw new Error();
      expect(capped.response.summary.status).toBe("history-pending");
      const input = vi.mocked(t.deps.computeRecap).mock.calls.at(-1)![0];
      expect(input.accounts.every((x) => !x.historySilent && !x.historyUnavailable)).toBe(true);
    });

    it("stops waiting as soon as one account has delivered, leaving the silent ones out", async () => {
      const t = setup([acct("a", false), acct("b", false)], NOTHING_YET);
      await t.poll();
      t.setAccounts([acct("a", true), acct("b", false)]);
      t.api.getTransactions.mockImplementation(async (id: string) => (id === "a" ? [ONE_TRADE] : []));
      t.tick(CHECK_INTERVAL_MS);
      const step = await t.poll();
      expect(step.response.state).toBe("ready");
      if (step.response.state !== "ready") throw new Error();
      expect(step.response.summary.status).toBe("complete");
      const input = vi.mocked(t.deps.computeRecap).mock.calls.at(-1)![0];
      expect(input.accounts.map((x) => [x.id, !!x.historySilent, x.initialSyncCompleted])).toEqual([["a", false, true], ["b", true, true]]);
    });

    it("does not wait on an account whose brokerage refuses history", async () => {
      const t = setup([acct("a", false)], NOTHING_YET);
      t.api.getTransactions.mockRejectedValue(new SnapTradeHttpError(403, "/accounts/a/transactions", null));
      expect((await t.poll()).response.state).toBe("ready");
    });

    it("never waits a second time: a rebuild after a finished build pulls once and answers", async () => {
      const t = setup([acct("a", false)], NOTHING_YET);
      await t.poll();
      t.tick(WAIT_CAP_MS);
      expect((await t.poll()).response.state).toBe("ready");
      const pulls = t.api.getTransactions.mock.calls.length;

      t.tick(5_000);
      t.session = resetBuild(t.session);
      const again = await t.poll();
      expect(again.response.state).toBe("ready");
      if (again.response.state !== "ready") throw new Error();
      expect(again.response.summary.status).toBe("history-pending");
      expect(again.response.summary.generatedAt).toBe(new Date(T0 + WAIT_CAP_MS + 5_000).toISOString());
      expect(t.api.getTransactions).toHaveBeenCalledTimes(pulls + 1);
      expect(t.session.build.phase).toBe("done");

      // Once the brokerage has delivered, the next rebuild is complete.
      t.setAccounts([acct("a", true)]);
      t.setTransactions([ONE_TRADE]);
      t.session = resetBuild(t.session);
      const full = await t.poll();
      if (full.response.state !== "ready") throw new Error();
      expect(full.response.summary.status).toBe("complete");
    });

    it("still waits on a rebuild when no build has finished yet", async () => {
      const t = setup([], NOTHING_YET);
      expect((await t.poll()).response.state).toBe("no-accounts");
      t.setAccounts([acct("a", false)]);
      t.session = resetBuild(t.session);
      expect((await t.poll()).response.state).toBe("building");
      expect(t.session.build.phase).toBe("waiting");
    });

    it("logs what each account reports and how much arrived, never an account id", async () => {
      const t = setup([{ ...acct("acct-secret-1", true) }, { kind: "investment", id: "acct-secret-2" }]);
      const info = vi.fn();
      t.deps.info = info;
      await t.poll();
      const lines = info.mock.calls.map((c) => String(c[0]));
      expect(lines.some((l) => l.includes("done") && l.includes("unreported"))).toBe(true);
      expect(lines.some((l) => l.includes("transactions per account: 1, 1"))).toBe(true);
      expect(lines.join("\n")).not.toContain("acct-secret");

      const silent = setup([acct("acct-secret-1", true), { ...acct("acct-secret-2", false), status: "closed" }]);
      silent.api.getTransactions.mockImplementation(async (id: string) => (id === "acct-secret-1" ? [ONE_TRADE] : []));
      silent.deps.info = info;
      info.mockClear();
      await silent.poll();
      const said = info.mock.calls.map((c) => String(c[0])).join("\n");
      expect(said).toContain("syncing[closed]");
      expect(said).toContain("left out as never synced: 1");
      expect(said).not.toContain("acct-secret");
    });
  });

  it("answers no-accounts for an empty grant", async () => {
    const empty = setup([]);
    expect((await empty.poll()).response).toEqual({ state: "no-accounts", paperOnly: false });
    expect(empty.session.build.phase).toBe("new");
  });

  describe("a grant with paper accounts only", () => {
    it("builds a paper recap from them, without counting a real account", async () => {
      const t = setup([acct("p", true, true)]);
      t.deps.computeRecap = realComputeRecap;
      const step = await t.poll();
      expect(step.response.state).toBe("ready");
      expect(t.api.getTransactions).toHaveBeenCalledWith("p", expect.anything());
      expect((await t.store.getSummary("sid-1"))?.paperRecap).toBe(true);
      expect(t.deps.track).not.toHaveBeenCalled();
      expect(t.session.realAccountTracked).toBe(false);
    });

    it("never ranks a paper recap", async () => {
      const t = setup([acct("p", true, true)]);
      vi.mocked(t.deps.computeRecap).mockReturnValue({ ...TRADER_STATS, paperRecap: true });
      const record = vi.spyOn(t.ranks, "record");
      const step = await t.poll();
      if (step.response.state !== "ready") throw new Error();
      expect(step.response.summary.rank).toBeNull();
      expect(record).not.toHaveBeenCalled();
    });

    it("waits on a paper account that is still syncing", async () => {
      const t = setup([acct("p", false, true)], NOTHING_YET);
      expect((await t.poll()).response.state).toBe("building");
      expect(t.session.build.phase).toBe("waiting");
      t.setAccounts([acct("p", true, true)]);
      t.setTransactions([ONE_TRADE]);
      t.tick(CHECK_INTERVAL_MS);
      expect((await t.poll()).response.state).toBe("ready");
    });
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
    const t = setup([acct("a", false)], NOTHING_YET);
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
      const t = setup([acct("a", false)], NOTHING_YET);
      const record = vi.spyOn(t.ranks, "record");
      const first = await t.poll();
      if (first.response.state !== "building") throw new Error();
      expect(first.response.summary?.rank).toBeNull();
      expect(record).not.toHaveBeenCalled();
      t.setAccounts([acct("a", true)]);
      t.setTransactions([ONE_TRADE]);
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
