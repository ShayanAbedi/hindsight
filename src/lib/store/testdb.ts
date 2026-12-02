import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Sql } from "./postgres";

/**
 * Test only: a real Postgres running in this process, with the schema file
 * the owner pastes into Neon. The drivers under test run the same SQL here as
 * they do there.
 */
export const SCHEMA_SQL = readFileSync(new URL("../../../neon/schema.sql", import.meta.url), "utf8");

export async function testDb(): Promise<{ sql: Sql; db: PGlite }> {
  const db = new PGlite();
  await db.exec(SCHEMA_SQL);
  const sql: Sql = async (text, params = []) => (await db.query<Record<string, unknown>>(text, params)).rows;
  return { sql, db };
}
