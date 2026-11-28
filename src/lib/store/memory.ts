import type { RecapStore, RecapSummary, ShareCard, ShareCardDraft } from "@/lib/contracts";
import { newShareCardId, SUMMARY_TTL_MS } from "./shared";

/** Default store when Supabase is not configured. Lives as long as the server process. */
export class MemoryStore implements RecapStore {
  private summaries = new Map<string, { summary: RecapSummary; expiresAt: number }>();
  private cardsBySession = new Map<string, ShareCard>();

  constructor(private readonly now: () => number = Date.now) {}

  async getSummary(sessionId: string) {
    const entry = this.summaries.get(sessionId);
    if (!entry) return null;
    if (entry.expiresAt <= this.now()) {
      this.summaries.delete(sessionId);
      return null;
    }
    return entry.summary;
  }

  async putSummary(sessionId: string, summary: RecapSummary) {
    this.summaries.set(sessionId, { summary, expiresAt: this.now() + SUMMARY_TTL_MS });
  }

  async getShareCard(id: string) {
    for (const card of this.cardsBySession.values()) if (card.id === id) return card;
    return null;
  }

  async getShareCardForSession(sessionId: string) {
    return this.cardsBySession.get(sessionId) ?? null;
  }

  async upsertShareCard(sessionId: string, draft: ShareCardDraft) {
    const now = new Date(this.now()).toISOString();
    const existing = this.cardsBySession.get(sessionId);
    const card: ShareCard = {
      ...draft,
      id: existing?.id ?? newShareCardId(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    this.cardsBySession.set(sessionId, card);
    return card;
  }

  async deleteSession(sessionId: string) {
    this.summaries.delete(sessionId);
    this.cardsBySession.delete(sessionId);
  }
}
