import { RECAP_YEAR, type AccountSnapshot, type Position, type QuizAnswers, type RecapInput, type Txn } from "@/lib/contracts";
import type { SnapTradeApi } from "./client";
import { SnapTradeHttpError } from "./http";
import { isInvestmentAccount, mapAccount, mapActivity, mapCash, mapPositions } from "./map";
import { historySync } from "./sync";
import type { RawAccount } from "./types";

export const YEAR_START = `${RECAP_YEAR}-01-01`;
const YEAR_END = `${RECAP_YEAR}-12-31`;

/** New York calendar date of an instant, YYYY-MM-DD. */
export function newYorkDate(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ms));
}

/** Yesterday in New York, kept inside the recap year. History lags a day, so today is never complete. */
export function recapAsOf(now: number): string {
  const yesterday = newYorkDate(now - 24 * 60 * 60 * 1000);
  if (yesterday < YEAR_START) return YEAR_START;
  if (yesterday > YEAR_END) return YEAR_END;
  return yesterday;
}

export function investmentAccounts(raw: RawAccount[]): RawAccount[] {
  return raw.filter(isInvestmentAccount);
}

export function realAccounts(raw: RawAccount[]): RawAccount[] {
  return investmentAccounts(raw).filter((a) => a.is_paper !== true);
}

/**
 * The accounts a recap is built from: the real ones, or the paper ones when
 * the grant has no real account (a paper recap, docs/adr/0008). The two never mix.
 */
export function recapAccounts(raw: RawAccount[]): RawAccount[] {
  const real = realAccounts(raw);
  return real.length > 0 ? real : investmentAccounts(raw);
}

/** The recap's accounts whose first history sync is still running: the only ones worth waiting for. */
export function syncingAccounts(raw: RawAccount[]): RawAccount[] {
  return recapAccounts(raw).filter((a) => historySync(a) === "syncing");
}

/** 403 on history means the brokerage does not share it: skip the account and say so. */
function isHistoryRefused(err: unknown): boolean {
  return err instanceof SnapTradeHttpError && err.status === 403;
}

/** Positions that cannot be read (403/404) leave that account without holdings rather than failing the recap. */
function isPositionsUnavailable(err: unknown): boolean {
  return err instanceof SnapTradeHttpError && (err.status === 403 || err.status === 404);
}

/**
 * Pulls everything a recap needs. Accounts run in parallel; each account's
 * calls run in order under its rate limit. Beside a real account, paper
 * accounts are listed and flagged but their positions and transactions are
 * never fetched; with no real account they are pulled like any other.
 * `history: false` builds the holdings-first partial (no transaction calls).
 */
export async function fetchRecapInput(
  api: SnapTradeApi,
  opts: { now: number; quiz: QuizAnswers | null; history: boolean; accounts?: RawAccount[] },
): Promise<RecapInput> {
  const rawAccounts = investmentAccounts(opts.accounts ?? (await api.listAccounts()));
  const asOf = recapAsOf(opts.now);
  const pulled = new Set(recapAccounts(rawAccounts).map((a) => a.id));

  const perAccount = await Promise.all(
    rawAccounts.map(async (raw) => {
      if (!pulled.has(raw.id)) {
        return { snapshot: mapAccount(raw, { historyUnavailable: false, cash: [] }), positions: [], txns: [] };
      }

      let rawPositions: Awaited<ReturnType<SnapTradeApi["getPositions"]>> = [];
      try {
        rawPositions = await api.getPositions(raw.id);
      } catch (err) {
        if (!isPositionsUnavailable(err)) throw err;
      }

      let historyUnavailable = false;
      let txns: Txn[] = [];
      if (opts.history) {
        try {
          const activities = await api.getTransactions(raw.id, { startDate: YEAR_START, endDate: asOf });
          txns = activities
            .map((a) => mapActivity(raw.id, a))
            .filter((t): t is Txn => t !== null && t.date >= `${YEAR_START}T00:00:00Z`);
        } catch (err) {
          if (!isHistoryRefused(err)) throw err;
          historyUnavailable = true;
        }
      }

      const snapshot: AccountSnapshot = mapAccount(raw, { historyUnavailable, cash: mapCash(rawPositions) });
      return { snapshot, positions: mapPositions(raw.id, rawPositions), txns };
    }),
  );

  return {
    year: RECAP_YEAR,
    asOf,
    accounts: perAccount.map((a) => a.snapshot),
    positions: perAccount.flatMap((a): Position[] => a.positions),
    transactions: perAccount.flatMap((a) => a.txns),
    quiz: opts.quiz,
  };
}
