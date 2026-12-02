import type { BigDaySection, ListingMoment, QuizAnswers, QuizChoice, QuizKey, QuizReceipt, RecapStats, WorstDaysSection } from "@/lib/contracts";

/**
 * Quiz receipts. The build works out, for each moment, which answers the
 * trades bear out (the key) and stamps a receipt for the answer it was given.
 * The quiz is answered while the recap loads, so an answer can arrive after
 * the build: `withQuizAnswers` stamps the same receipt from the key.
 */

/** The receipt for one answer, or null when there is no answer or the data cannot back a receipt. */
export function stampReceipt(said: QuizChoice | undefined, key: QuizKey | null | undefined): QuizReceipt | null {
  return said && key ? { said, matches: key[said] } : null;
}

/** Which listing each quiz moment is about. */
const LISTING_MOMENT = { SPCX: "spcx-listing", ANT: "ant-listing" } as const satisfies Record<ListingMoment["symbol"], keyof QuizAnswers>;

type Keyed = BigDaySection | ListingMoment | WorstDaysSection;

/** A section with its receipt restamped. A moment with no new answer, or built before keys existed, is left as it is. */
function restamp<T extends Keyed>(section: T, said: QuizChoice | undefined): T {
  if (!said || section.quizKey === undefined) return section;
  return { ...section, quiz: stampReceipt(said, section.quizKey) };
}

/**
 * The summary with receipts for these answers. Pure: it returns a new summary
 * and leaves the one it was given alone. With no answers it returns the same
 * summary.
 */
export function withQuizAnswers<T extends RecapStats>(summary: T, answers: QuizAnswers | null | undefined): T {
  if (!answers || Object.keys(answers).length === 0) return summary;
  return {
    ...summary,
    nov5: summary.nov5 && restamp(summary.nov5, answers["nov5-selloff"]),
    listings: summary.listings && summary.listings.map((l) => restamp(l, answers[LISTING_MOMENT[l.symbol]])),
    worstDays: summary.worstDays && restamp(summary.worstDays, answers["nov5-selloff"]),
  };
}
