import { describe, expect, it } from "vitest";
import { pickDriver } from "./driver";

describe("which store the app uses", () => {
  it("uses memory when nothing is configured", () => {
    expect(pickDriver({})).toBe("memory");
    expect(pickDriver({ SUPABASE_URL: "https://x.supabase.co" })).toBe("memory");
    expect(pickDriver({ DATABASE_URL: "" })).toBe("memory");
  });

  it("uses Postgres when a connection string is set", () => {
    expect(pickDriver({ DATABASE_URL: "postgres://u:p@host.neon.tech/db" })).toBe("postgres");
  });

  it("uses Supabase when its URL and key are both set", () => {
    expect(pickDriver({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k" })).toBe("supabase");
  });

  it("prefers Supabase when both are set, as before", () => {
    expect(pickDriver({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k", DATABASE_URL: "postgres://x" })).toBe("supabase");
  });
});
