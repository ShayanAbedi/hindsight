import type {
  EventProps,
  FunnelEvent,
  QuizAnswers,
  RankStore,
  RecapInput,
  RecapRank,
  RecapResponse,
  RecapStats,
  RecapStore,
  RecapSummary,
  Roast,
} from "@/lib/contracts";
import type { SessionData } from "@/lib/session/types";
import { SignedOutError } from "@/lib/session/tokens";
import type { SnapTradeApi } from "@/lib/snaptrade/client";
import { RateLimitedError, SnapTradeHttpError } from "@/lib/snaptrade/http";
import { fetchRecapInput, realAccounts, recapAccounts, syncingAccounts } from "@/lib/snaptrade/input";
import { historySync } from "@/lib/snaptrade/sync";
import type { RawAccount } from "@/lib/snaptrade/types";
import { scoresFromCard } from "@/lib/store/rank";

/**
 * The recap build job (docs/spec.md "Waiting", docs/adr/0005). Each
 * `GET /api/recap` calls `advanceBuild` once; the state it returns goes back
 * into the session cookie, so the job survives across requests and servers.
 *
 *   new ── pull everything, history included
 *    ├─(no account is silent)──────────────────────────────────────▶ done
 *    ├─(some account has delivered: leave the silent ones out)─────▶ done
 *    ├─(a rebuild after a finished build)──────────────────────────▶ done
 *    └─(every account is silent: store the partial)──▶ waiting
 *                                                     │ every 10 s: check the accounts list
 *                                                     ├─(an account is no longer syncing)──▶ pull, done
 *                                                     └─(60 s cap)────────────▶ pull, done (history-pending)
 *   no accounts ▶ `no-accounts`, stays `new` so the next call looks again.
 *
 * The accounts are the real ones, or the paper ones when the grant has no real
 * account (a paper recap, docs/adr/0008): built the same way, never ranked,
 * never counted as a real account.
 *
 * A *silent* account is one whose first history sync has never finished and
 * which has no transactions (and is not refused them). The wait is only for a
 * person whose every account is silent: a brokerage connected moments ago.
 * A silent account among others that have delivered is left out and named in
 * the recap's notices, because some accounts never sync history at all and
 * would otherwise hold every recap for the full minute and mark it pending. Nobody sits
 * through the wait twice.
 */

export const CHECK_INTERVAL_MS = 10_000;
export const WAIT_CAP_MS = 60_000;
/** The partial's finale is rarely reached before the real build replaces it; don't hold holdings up for the model. */
export const PARTIAL_ROAST_TIMEOUT_MS = 1_000;
/** The rank is a nicety; a slow rank store must not hold the recap up. */
export const RANK_TIMEOUT_MS = 3_000;
const MIN_RETRY_MS = 1_000;

export interface BuildDeps {
  api: SnapTradeApi;
  store: RecapStore;
  /** Anonymous rank rows; recorded on the final build only. */
  ranks: RankStore;
  computeRecap: (input: RecapInput) => RecapStats;
  generateRoast: (stats: RecapStats, opts?: { timeoutMs?: number }) => Promise<Roast>;
  track: (event: FunnelEvent, props?: EventProps) => Promise<void>;
  quiz: QuizAnswers | null;
  now: () => number;
  log?: (message: string, err: unknown) => void;
  /** One line per decision, for the server log. Counts and sync states only: never an id, a symbol or an amount. */
  info?: (message: string) => void;
}

export interface BuildStep {
  response: RecapResponse;
  /** The session to write back, or null to clear it (signed out). */
  session: SessionData | null;
}

const building = (summary: RecapSummary | null, retryAfterMs: number): RecapResponse => ({
  state: "building",
  summary,
  retryAfterMs: Math.max(MIN_RETRY_MS, Math.round(retryAfterMs)),
});

export async function advanceBuild(session: SessionData, deps: BuildDeps): Promise<BuildStep> {
  try {
    return await step(session, deps);
  } catch (err) {
    if (err instanceof SignedOutError || (err instanceof SnapTradeHttpError && err.status === 401)) {
      return { response: { state: "unauthenticated" }, session: null };
    }
    if (err instanceof RateLimitedError) {
      const partial = session.build.phase === "new" ? null : await deps.store.getSummary(session.sid).catch(() => null);
      return { response: building(partial, err.retryAfterMs), session };
    }
    (deps.log ?? console.error)("[recap] build failed", err);
    return {
      response: { state: "error", message: "We couldn't reach your brokerage just now. Try again in a minute." },
      session,
    };
  }
}

/**
 * Starts over: the next step lists accounts again and replaces the stored
 * summary. After a finished build the person has already had their wait, so
 * the rebuild answers from one pull.
 */
export function resetBuild(session: SessionData): SessionData {
  return { ...session, build: session.build.phase === "done" ? { phase: "new", again: true } : { phase: "new" } };
}

async function step(session: SessionData, deps: BuildDeps): Promise<BuildStep> {
  const { store } = deps;
  const now = deps.now();
  const build = session.build;

  if (build.phase === "done") {
    const summary = await store.getSummary(session.sid);
    if (summary) return { response: { state: "ready", summary }, session };
    // Expired or lost (a store restart): build again.
    return step(resetBuild(session), deps);
  }

  if (build.phase === "waiting") {
    const elapsed = now - build.startedAt;
    const sinceCheck = now - build.checkedAt;
    if (elapsed < WAIT_CAP_MS && sinceCheck < CHECK_INTERVAL_MS) {
      const partial = await store.getSummary(session.sid);
      const wait = Math.min(CHECK_INTERVAL_MS - sinceCheck, WAIT_CAP_MS - elapsed);
      return { response: building(partial, wait), session };
    }

    const accounts = await deps.api.listAccounts();
    session = await noteRealAccount(session, accounts, deps);
    if (recapAccounts(accounts).length === 0) return noAccounts(session);

    // Checked on the flags alone, so the wait costs one request per check: a pull follows only when it can end the wait.
    const delivered = syncingAccounts(accounts).length < recapAccounts(accounts).length;
    if (delivered || elapsed >= WAIT_CAP_MS) {
      deps.info?.(`[recap] waited ${Math.round(elapsed / 1000)} s; ${describeSync(accounts)}`);
      const input = await fetchRecapInput(deps.api, { now, quiz: deps.quiz, history: true, accounts });
      return finish(session, settle(input, accounts), deps);
    }

    const partial = await store.getSummary(session.sid);
    return {
      response: building(partial, Math.min(CHECK_INTERVAL_MS, WAIT_CAP_MS - elapsed)),
      session: { ...session, build: { ...build, checkedAt: now } },
    };
  }

  // phase "new"
  const accounts = await deps.api.listAccounts();
  session = await noteRealAccount(session, accounts, deps);
  if (recapAccounts(accounts).length === 0) return noAccounts(session);
  deps.info?.(`[recap] ${describeSync(accounts)}${build.again ? "; rebuild, no wait" : ""}`);
  const input = await fetchRecapInput(deps.api, { now, quiz: deps.quiz, history: true, accounts });
  const verdict = settle(input, accounts);
  if (!verdict.wait || build.again) return finish(session, verdict, deps);

  // Stored so a person who leaves during the wait still has something; the next visit finishes the build.
  const stats = deps.computeRecap(input);
  const roast = await deps.generateRoast(stats, { timeoutMs: PARTIAL_ROAST_TIMEOUT_MS });
  const partial: RecapSummary = { ...stats, generatedAt: new Date(now).toISOString(), status: "history-pending", roast, rank: null };
  await store.putSummary(session.sid, partial);
  return {
    response: building(partial, CHECK_INTERVAL_MS),
    session: { ...session, build: { phase: "waiting", startedAt: now, checkedAt: now } },
  };
}

interface Verdict {
  /** Every account is silent: only waiting can help. */
  wait: boolean;
  /** The pull, with silent accounts marked `historySilent` when the recap goes ahead without them. */
  input: RecapInput;
  /** A first sync is still running on an account the recap counts, so its history may be incomplete. */
  pending: boolean;
  leftOut: number;
}

/** Reads one full pull: can the recap be built from it, and which accounts does it go ahead without? */
function settle(input: RecapInput, accounts: RawAccount[]): Verdict {
  const syncing = syncingAccounts(accounts);
  const silent = new Set(syncing.filter((a) => !hasHistory(input, a.id)).map((a) => a.id));
  if (silent.size === 0) return { wait: false, input, pending: syncing.length > 0, leftOut: 0 };
  if (silent.size === recapAccounts(accounts).length) return { wait: true, input, pending: true, leftOut: 0 };
  return {
    wait: false,
    input: {
      ...input,
      accounts: input.accounts.map((a) => (silent.has(a.id) ? { ...a, initialSyncCompleted: true, historySilent: true } : a)),
    },
    pending: syncing.length > silent.size,
    leftOut: silent.size,
  };
}

/** Turns one full pull into the stored summary. */
async function finish(session: SessionData, verdict: Verdict, deps: BuildDeps): Promise<BuildStep> {
  const { input } = verdict;
  const now = deps.now();
  const stats = deps.computeRecap(input);
  // Paper accounts are never counted in the rank.
  const [roast, rank] = await Promise.all([deps.generateRoast(stats), stats.paperRecap ? null : recordRank(session.sid, stats, deps)]);
  const summary: RecapSummary = {
    ...stats,
    generatedAt: new Date(now).toISOString(),
    status: verdict.pending ? "history-pending" : stats.status,
    roast,
    rank,
  };
  await deps.store.putSummary(session.sid, summary);
  deps.info?.(`[recap] built mode=${summary.mode} status=${summary.status}${summary.paperRecap ? " paper" : ""}; ${describeInput(input)}; left out as never synced: ${verdict.leftOut}`);
  return {
    response: { state: "ready", summary },
    session: { ...session, build: { phase: "done", builtAt: deps.now() } },
  };
}

/**
 * Records the card's six scores and returns where they stand. Never fails the
 * recap: a rank store error leaves `rank` null. The store keys the row by the
 * session, so a rebuild keeps the person's number.
 */
async function recordRank(sessionId: string, stats: RecapStats, deps: BuildDeps): Promise<RecapRank | null> {
  if (!stats.card) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      deps.ranks.record(sessionId, scoresFromCard(stats.card)),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`rank store took over ${RANK_TIMEOUT_MS} ms`)), RANK_TIMEOUT_MS);
      }),
    ]);
  } catch (err) {
    (deps.log ?? console.error)("[recap] rank failed", err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** History has arrived for this account, or never will (the brokerage refuses it). */
function hasHistory(input: RecapInput, accountId: string): boolean {
  return (
    input.accounts.some((a) => a.id === accountId && a.historyUnavailable) ||
    input.transactions.some((t) => t.accountId === accountId)
  );
}

function describeSync(accounts: RawAccount[]): string {
  const counted = recapAccounts(accounts);
  const kind = realAccounts(accounts).length > 0 ? "real" : "paper";
  // A syncing account's status says why it may never deliver (closed, unavailable).
  const state = (a: RawAccount) => (historySync(a) === "syncing" ? `syncing[${a.status ?? "no status"}]` : historySync(a));
  return `history sync per ${kind} account: ${counted.map(state).join(", ") || "none"}`;
}

function describeInput(input: RecapInput): string {
  const real = input.accounts.filter((a) => !a.isPaper);
  const counted = real.length > 0 ? real : input.accounts;
  const counts = counted.map((a) => input.transactions.filter((t) => t.accountId === a.id).length);
  const without = counted.filter((a) => a.historyUnavailable).length;
  return `transactions per account: ${counts.join(", ") || "none"}; accounts without history: ${without}`;
}

function noAccounts(session: SessionData): BuildStep {
  return {
    // `paperOnly` is kept for the contract; a paper-only grant now gets a paper recap, so it is never true.
    response: { state: "no-accounts", paperOnly: false },
    session: { ...session, build: { phase: "new" } },
  };
}

/** Records `real_account_present` once per session. */
async function noteRealAccount(session: SessionData, accounts: RawAccount[], deps: BuildDeps): Promise<SessionData> {
  if (session.realAccountTracked) return session;
  const real = realAccounts(accounts).length;
  if (real === 0) return session;
  await deps.track("real_account_present", { accounts: real }).catch(() => undefined);
  return { ...session, realAccountTracked: true };
}
