import { createClient } from "@supabase/supabase-js";
import type { RecapStore } from "@/lib/contracts";
import { MemoryStore } from "./memory";
import { SupabaseStore } from "./supabase";

export { MemoryStore } from "./memory";
export { SupabaseStore } from "./supabase";

/**
 * SEAM (owned by the data area). The Supabase driver when `SUPABASE_URL` and
 * `SUPABASE_SERVICE_ROLE_KEY` are set; otherwise an in-memory store that
 * lives as long as the server process.
 */
const globalForStore = globalThis as unknown as { __recapStore?: RecapStore };

function createStore(): RecapStore {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    return new SupabaseStore(
      createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }),
    );
  }
  if (process.env.NODE_ENV === "production") {
    console.warn("[store] Supabase is not configured; using the in-memory store");
  }
  return new MemoryStore();
}

export function getStore(): RecapStore {
  return (globalForStore.__recapStore ??= createStore());
}
