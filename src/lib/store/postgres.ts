import type { RecapStore, RecapSummary, ShareCard, ShareCardDraft } from "@/lib/contracts";
import { newShareCardId, SUMMARY_TTL_MS } from "./shared";

/**
 * One parameterised query. Rows come back as objects keyed by column name.
 * The app hands this the Neon driver's HTTP query function; the tests hand it
 * an in-process Postgres.
 */
export type Sql = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

/**
 * Plain-Postgres driver for `RecapStore`, used with Neon. Server side only:
 * the connection string is the only way in. Schema: neon/schema.sql.
 *
 * Every method is one statement, so each is atomic over Neon's HTTP
 * endpoint, which has no session to hold a transaction open.
 */

/** A jsonb column, whether the driver parsed it or handed back text. */
function json<T>(value: unknown): T {
  return (typeof value === "string" ? JSON.parse(value) : value) as T;
}

/** A timestamptz column as the ISO string the rest of the app uses. */
function iso(value: unknown): string {
  return (value instanceof Date ? value : new Date(String(value))).toISOString();
}

function toCard(row: Record<string, unknown>): ShareCard {
  return { ...json<ShareCardDraft>(row.card), id: String(row.id), createdAt: iso(row.created_at), updatedAt: iso(row.updated_at) };
}

export class PostgresStore implements RecapStore {
  constructor(
    private readonly sql: Sql,
    private readonly now: () => number = Date.now,
  ) {}

  private async run(op: string, text: string, params: unknown[]): Promise<Record<string, unknown>[]> {
    try {
      return await this.sql(text, params);
    } catch (err) {
      throw new Error(`store ${op} failed: ${err instanceof Error ? err.message : "unknown error"}`);
    }
  }

  private at(offsetMs = 0): string {
    return new Date(this.now() + offsetMs).toISOString();
  }

  async getSummary(sessionId: string): Promise<RecapSummary | null> {
    const rows = await this.run(
      "getSummary",
      "select summary from public.recap_summaries where session_id = $1 and expires_at > $2::timestamptz",
      [sessionId, this.at()],
    );
    return rows[0] ? json<RecapSummary>(rows[0].summary) : null;
  }

  async putSummary(sessionId: string, summary: RecapSummary): Promise<void> {
    // The same statement clears every other session's expired summary, so the
    // seven-day promise holds without a scheduled job. This session's own row
    // is left to the upsert: one statement cannot delete and rewrite one row.
    await this.run(
      "putSummary",
      `with gone as (
         delete from public.recap_summaries where expires_at <= $4::timestamptz and session_id <> $1
       )
       insert into public.recap_summaries (session_id, summary, expires_at)
       values ($1, $2::jsonb, $3::timestamptz)
       on conflict (session_id) do update set summary = excluded.summary, expires_at = excluded.expires_at`,
      [sessionId, JSON.stringify(summary), this.at(SUMMARY_TTL_MS), this.at()],
    );
  }

  async getShareCard(id: string): Promise<ShareCard | null> {
    const rows = await this.run("getShareCard", "select id, card, created_at, updated_at from public.share_cards where id = $1", [id]);
    return rows[0] ? toCard(rows[0]) : null;
  }

  async getShareCardForSession(sessionId: string): Promise<ShareCard | null> {
    const rows = await this.run(
      "getShareCardForSession",
      "select id, card, created_at, updated_at from public.share_cards where session_id = $1",
      [sessionId],
    );
    return rows[0] ? toCard(rows[0]) : null;
  }

  async upsertShareCard(sessionId: string, draft: ShareCardDraft): Promise<ShareCard> {
    // The new id is used only when the session has no card yet, so a card keeps its id and link.
    const rows = await this.run(
      "upsertShareCard",
      `insert into public.share_cards (id, session_id, card, created_at, updated_at)
       values ($1, $2, $3::jsonb, $4::timestamptz, $4::timestamptz)
       on conflict (session_id) do update set card = excluded.card, updated_at = excluded.updated_at
       returning id, card, created_at, updated_at`,
      [newShareCardId(), sessionId, JSON.stringify(draft), this.at()],
    );
    if (!rows[0]) throw new Error("store upsertShareCard failed: no row returned");
    return toCard(rows[0]);
  }

  async deleteSession(sessionId: string): Promise<void> {
    await this.run(
      "deleteSession",
      `with summaries as (delete from public.recap_summaries where session_id = $1)
       delete from public.share_cards where session_id = $1`,
      [sessionId],
    );
  }
}
