import type { SupabaseClient } from "@supabase/supabase-js";
import type { RecapStore, RecapSummary, ShareCard, ShareCardDraft } from "@/lib/contracts";
import { newShareCardId, SUMMARY_TTL_MS } from "./shared";

/**
 * Supabase driver for `RecapStore`. Uses the service-role key, server side
 * only; the tables have RLS on with no policies, so no other role can read
 * them. Schema: supabase/migrations/20261128000000_recap_store.sql.
 */

export const TABLES = { summaries: "recap_summaries", cards: "share_cards" } as const;

interface SummaryRow {
  session_id: string;
  summary: RecapSummary;
  expires_at: string;
}

interface CardRow {
  id: string;
  session_id: string;
  card: ShareCardDraft;
  created_at: string;
  updated_at: string;
}

function fail(op: string, error: { message: string } | null): never {
  throw new Error(`store ${op} failed: ${error?.message ?? "unknown error"}`);
}

function toCard(row: CardRow): ShareCard {
  return { ...row.card, id: row.id, createdAt: row.created_at, updatedAt: row.updated_at };
}

export class SupabaseStore implements RecapStore {
  constructor(
    private readonly db: SupabaseClient,
    private readonly now: () => number = Date.now,
  ) {}

  async getSummary(sessionId: string): Promise<RecapSummary | null> {
    const { data, error } = await this.db
      .from(TABLES.summaries)
      .select("summary, expires_at")
      .eq("session_id", sessionId)
      .gt("expires_at", new Date(this.now()).toISOString())
      .maybeSingle<Pick<SummaryRow, "summary" | "expires_at">>();
    if (error) fail("getSummary", error);
    return data?.summary ?? null;
  }

  async putSummary(sessionId: string, summary: RecapSummary): Promise<void> {
    const row: SummaryRow = {
      session_id: sessionId,
      summary,
      expires_at: new Date(this.now() + SUMMARY_TTL_MS).toISOString(),
    };
    const { error } = await this.db.from(TABLES.summaries).upsert(row, { onConflict: "session_id" });
    if (error) fail("putSummary", error);
  }

  async getShareCard(id: string): Promise<ShareCard | null> {
    const { data, error } = await this.db.from(TABLES.cards).select("*").eq("id", id).maybeSingle<CardRow>();
    if (error) fail("getShareCard", error);
    return data ? toCard(data) : null;
  }

  async getShareCardForSession(sessionId: string): Promise<ShareCard | null> {
    const { data, error } = await this.db
      .from(TABLES.cards)
      .select("*")
      .eq("session_id", sessionId)
      .maybeSingle<CardRow>();
    if (error) fail("getShareCardForSession", error);
    return data ? toCard(data) : null;
  }

  async upsertShareCard(sessionId: string, draft: ShareCardDraft): Promise<ShareCard> {
    const now = new Date(this.now()).toISOString();
    // Update first so the card keeps its id and link.
    const updated = await this.db
      .from(TABLES.cards)
      .update({ card: draft, updated_at: now })
      .eq("session_id", sessionId)
      .select("*")
      .maybeSingle<CardRow>();
    if (updated.error) fail("upsertShareCard", updated.error);
    if (updated.data) return toCard(updated.data);

    const inserted = await this.db
      .from(TABLES.cards)
      .insert({ id: newShareCardId(), session_id: sessionId, card: draft, created_at: now, updated_at: now })
      .select("*")
      .single<CardRow>();
    if (inserted.error) {
      // Lost a race with another insert for the same session: read the winner.
      const existing = await this.getShareCardForSession(sessionId);
      if (existing) return this.upsertShareCard(sessionId, draft);
      fail("upsertShareCard", inserted.error);
    }
    return toCard(inserted.data);
  }

  async deleteSession(sessionId: string): Promise<void> {
    const [a, b] = await Promise.all([
      this.db.from(TABLES.summaries).delete().eq("session_id", sessionId),
      this.db.from(TABLES.cards).delete().eq("session_id", sessionId),
    ]);
    if (a.error) fail("deleteSession", a.error);
    if (b.error) fail("deleteSession", b.error);
  }
}
