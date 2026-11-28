import type { MomentId } from "./input";

/**
 * A dated market event the recap or quiz refers to. `fact` is the one line a
 * slide may print, and only when `verified` is true (checked against daily
 * closes from a market data source). No person's name and no reason for a
 * move ever appears in `title` or `fact`.
 */
export interface MarketMoment {
  id: MomentId;
  /** YYYY-MM-DD, the New York trading day. */
  date: string;
  /** Present for a window rather than a single day. */
  endDate?: string;
  title: string;
  /** What the quiz asks about this moment. */
  quizPrompt: string;
  fact: string;
  verified: boolean;
}
