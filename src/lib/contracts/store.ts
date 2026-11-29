import type { ShareCard, ShareCardDraft } from "./share";
import type { RecapRank, RecapSummary, ScoreId } from "./summary";

/**
 * Everything the server persists: one Recap Summary per session (expires
 * after 7 days) and at most one Share Card per session (kept until deleted).
 * No raw transactions, no tokens, no identity.
 */
export interface RecapStore {
  getSummary(sessionId: string): Promise<RecapSummary | null>;
  putSummary(sessionId: string, summary: RecapSummary): Promise<void>;

  getShareCard(id: string): Promise<ShareCard | null>;
  getShareCardForSession(sessionId: string): Promise<ShareCard | null>;
  /** Creates the session's card, or replaces its content keeping the same id. */
  upsertShareCard(sessionId: string, draft: ShareCardDraft): Promise<ShareCard>;

  /** Delete-my-data: removes the summary and the share card. */
  deleteSession(sessionId: string): Promise<void>;
}

/**
 * The anonymous numbers behind ranking: one row per recap holding its six
 * scores and its arrival number. No identity, no dollar amounts, nothing that
 * says whose it is. Kept after the summary expires, until the season ends.
 */
export interface RankStore {
  /**
   * Records this session's scores (replacing its earlier ones, keeping its
   * number) and returns where it stands among all recaps now.
   */
  record(sessionId: string, scores: Record<ScoreId, number>): Promise<RecapRank>;
  /** Delete-my-data: removes this session's row. */
  remove(sessionId: string): Promise<void>;
}

/** The signed-in browser session. Tokens stay inside `src/lib/session`. */
export interface Session {
  id: string;
}
