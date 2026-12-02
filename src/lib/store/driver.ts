export type StoreDriver = "supabase" | "postgres" | "memory";

/** The settings it reads: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL`. */
type Env = Record<string, string | undefined>;

/**
 * Which store the settings ask for. Supabase when its URL and key are both
 * set; otherwise plain Postgres (Neon) when `DATABASE_URL` is set; otherwise
 * memory, which forgets everything when the server process ends.
 */
export function pickDriver(env: Env): StoreDriver {
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) return "supabase";
  if (env.DATABASE_URL) return "postgres";
  return "memory";
}
