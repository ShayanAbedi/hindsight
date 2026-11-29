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
import { allSynced, fetchRecapInput, investmentAccounts, realAccounts } from "@/lib/snaptrade/input";
import type { RawAccount } from "@/lib/snaptrade/types";
import { scoresFromCard } from "@/lib/store/rank";

/**
 * The recap build job (docs/spec.md "Waiting", docs/adr/0005). Each
 * `GET /api/recap` calls `advanceBuild` once; the state it returns goes back
 * into the session cookie, so the job survives across requests and servers.
 *
 *   new ──(all real accounts synced)──────────────────────────────▶ done
 *    │
 *    └─(not synced: store holdings-first partial)──▶ waiting
 *                                                     │ every 10 s: check the accounts list
 *                                                     ├─(flag flips)──────────▶ done (complete)
 *                                                     └─(60 s cap)────────────▶ done (history-pending)
 *   no real accounts ▶ `no-accounts`, stays `new` so the next call looks again.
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

/** Starts over: the next step lists accounts again and replaces the stored summary. */
export function resetBuild(session: SessionData): SessionData {
  return { ...session, build: { phase: "new" } };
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
    if (realAccounts(accounts).length === 0) return noAccounts(session, accounts);

    const synced = allSynced(accounts);
    if (synced || elapsed >= WAIT_CAP_MS) return finalBuild(session, accounts, { capped: !synced }, deps);

    const partial = await store.getSummary(session.sid);
    return {
      response: building(partial, Math.min(CHECK_INTERVAL_MS, WAIT_CAP_MS - elapsed)),
      session: { ...session, build: { ...build, checkedAt: now } },
    };
  }

  // phase "new"
  const accounts = await deps.api.listAccounts();
  session = await noteRealAccount(session, accounts, deps);
  if (realAccounts(accounts).length === 0) return noAccounts(session, accounts);
  if (allSynced(accounts)) return finalBuild(session, accounts, { capped: false }, deps);

  // Holdings first, so the wait is never a spinner.
  const input = await fetchRecapInput(deps.api, { now, quiz: deps.quiz, history: false, accounts });
  const stats = deps.computeRecap(input);
  const roast = await deps.generateRoast(stats, { timeoutMs: PARTIAL_ROAST_TIMEOUT_MS });
  const partial: RecapSummary = { ...stats, generatedAt: new Date(now).toISOString(), status: "history-pending", roast, rank: null };
  await store.putSummary(session.sid, partial);
  return {
    response: building(partial, CHECK_INTERVAL_MS),
    session: { ...session, build: { phase: "waiting", startedAt: now, checkedAt: now } },
  };
}

async function finalBuild(
  session: SessionData,
  accounts: RawAccount[],
  opts: { capped: boolean },
  deps: BuildDeps,
): Promise<BuildStep> {
  const now = deps.now();
  const input = await fetchRecapInput(deps.api, { now, quiz: deps.quiz, history: true, accounts });
  const stats = deps.computeRecap(input);
  const [roast, rank] = await Promise.all([deps.generateRoast(stats), recordRank(session.sid, stats, deps)]);
  const summary: RecapSummary = {
    ...stats,
    generatedAt: new Date(now).toISOString(),
    status: opts.capped ? "history-pending" : stats.status,
    roast,
    rank,
  };
  await deps.store.putSummary(session.sid, summary);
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

function noAccounts(session: SessionData, accounts: RawAccount[]): BuildStep {
  return {
    response: { state: "no-accounts", paperOnly: investmentAccounts(accounts).length > 0 },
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
