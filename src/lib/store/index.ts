import { neon } from "@neondatabase/serverless";
import { createClient } from "@supabase/supabase-js";
import type { RankStore, RecapStore } from "@/lib/contracts";
import { pickDriver } from "./driver";
import { MemoryStore } from "./memory";
import { PostgresStore, type Sql } from "./postgres";
import { SupabaseStore } from "./supabase";
import { MemoryRankStore } from "./rank-memory";
import { PostgresRankStore } from "./rank-postgres";
import { SupabaseRankStore } from "./rank-supabase";

export { MemoryStore } from "./memory";
export { PostgresStore } from "./postgres";
export { SupabaseStore } from "./supabase";
export { MemoryRankStore } from "./rank-memory";
export { PostgresRankStore } from "./rank-postgres";
export { SupabaseRankStore } from "./rank-supabase";

/**
 * SEAM (owned by the data area). Three drivers behind one interface, chosen
 * by `pickDriver`: Supabase when `SUPABASE_URL` and
 * `SUPABASE_SERVICE_ROLE_KEY` are set; plain Postgres (Neon) when
 * `DATABASE_URL` is set; otherwise an in-memory store that lives as long as
 * the server process.
 */
const globalForStore = globalThis as unknown as { __recapStore?: RecapStore; __rankStore?: RankStore };

function supabase() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Neon's HTTP query function: one request per statement, no connection to keep open, so it suits a serverless host. */
function postgres(): Sql {
  const query = neon(process.env.DATABASE_URL!);
  return (text, params = []) => query.query(text, params);
}

function createStore(): RecapStore {
  const driver = pickDriver(process.env);
  if (driver === "supabase") return new SupabaseStore(supabase());
  if (driver === "postgres") return new PostgresStore(postgres());
  if (process.env.NODE_ENV === "production") {
    console.warn("[store] No database is configured; using the in-memory store");
  }
  return new MemoryStore();
}

export function getStore(): RecapStore {
  return (globalForStore.__recapStore ??= createStore());
}

/**
 * SEAM (owned by the data area). The anonymous rank rows behind "top 10% for
 * Nerve": the same driver as the recap store. In memory it forgets every
 * recap when the process restarts, so numbering starts again at 1.
 */
export function getRankStore(): RankStore {
  return (globalForStore.__rankStore ??= (() => {
    const driver = pickDriver(process.env);
    if (driver === "supabase") return new SupabaseRankStore(supabase());
    if (driver === "postgres") return new PostgresRankStore(postgres());
    return new MemoryRankStore();
  })());
}
