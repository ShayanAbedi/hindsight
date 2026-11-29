import { createClient } from "@supabase/supabase-js";
import type { RankStore, RecapStore } from "@/lib/contracts";
import { MemoryStore } from "./memory";
import { SupabaseStore } from "./supabase";
import { MemoryRankStore } from "./rank-memory";
import { SupabaseRankStore } from "./rank-supabase";

export { MemoryStore } from "./memory";
export { SupabaseStore } from "./supabase";
export { MemoryRankStore } from "./rank-memory";
export { SupabaseRankStore } from "./rank-supabase";

/**
 * SEAM (owned by the data area). The Supabase driver when `SUPABASE_URL` and
 * `SUPABASE_SERVICE_ROLE_KEY` are set; otherwise an in-memory store that
 * lives as long as the server process.
 */
const globalForStore = globalThis as unknown as { __recapStore?: RecapStore; __rankStore?: RankStore };

function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function createStore(): RecapStore {
  const db = supabase();
  if (db) return new SupabaseStore(db);
  if (process.env.NODE_ENV === "production") {
    console.warn("[store] Supabase is not configured; using the in-memory store");
  }
  return new MemoryStore();
}

export function getStore(): RecapStore {
  return (globalForStore.__recapStore ??= createStore());
}

/**
 * SEAM (owned by the data area). The anonymous rank rows behind "top 10% for
 * Nerve": Supabase when configured, otherwise in memory (which forgets every
 * recap when the process restarts, so numbering starts again at 1).
 */
export function getRankStore(): RankStore {
  return (globalForStore.__rankStore ??= (() => {
    const db = supabase();
    return db ? new SupabaseRankStore(db) : new MemoryRankStore();
  })());
}
