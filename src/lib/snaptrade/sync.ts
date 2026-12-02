import type { RawAccount } from "./types";

/**
 * Where an account's first history sync stands, as far as SnapTrade says:
 * - `done`: the flag is raised, or a sync has finished at least once.
 * - `syncing`: the flag is down and no sync has ever finished.
 * - `unreported`: the brokerage reports no history sync for this account.
 *   The sync fields are all optional, so there is nothing to wait for.
 */
export type HistorySync = "done" | "syncing" | "unreported";

export function historySync(raw: RawAccount): HistorySync {
  const tx = raw.sync_status?.transactions;
  if (!tx) return "unreported";
  if (tx.initial_sync_completed === true || tx.last_successful_sync) return "done";
  return tx.initial_sync_completed === false ? "syncing" : "unreported";
}
