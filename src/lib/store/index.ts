import type { RecapStore, RecapSummary, ShareCard, ShareCardDraft } from "@/lib/contracts";

/**
 * SEAM (owned by the data area). Placeholder: an in-memory store that lives
 * for the life of the dev server. The data area adds the Supabase driver and
 * picks it when its env vars are set.
 */
class MemoryStore implements RecapStore {
  private summaries = new Map<string, RecapSummary>();
  private cardsBySession = new Map<string, ShareCard>();

  async getSummary(sessionId: string) {
    return this.summaries.get(sessionId) ?? null;
  }

  async putSummary(sessionId: string, summary: RecapSummary) {
    this.summaries.set(sessionId, summary);
  }

  async getShareCard(id: string) {
    for (const card of this.cardsBySession.values()) if (card.id === id) return card;
    return null;
  }

  async getShareCardForSession(sessionId: string) {
    return this.cardsBySession.get(sessionId) ?? null;
  }

  async upsertShareCard(sessionId: string, draft: ShareCardDraft) {
    const now = new Date().toISOString();
    const existing = this.cardsBySession.get(sessionId);
    const card: ShareCard = {
      ...draft,
      id: existing?.id ?? crypto.randomUUID().replace(/-/g, "").slice(0, 12),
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

const globalForStore = globalThis as unknown as { __recapStore?: RecapStore };

export function getStore(): RecapStore {
  return (globalForStore.__recapStore ??= new MemoryStore());
}
