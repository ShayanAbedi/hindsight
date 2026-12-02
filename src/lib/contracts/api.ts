import type { ShareCard, ShareDesign, ShareImageSize, SharePalette } from "./share";
import type { RecapSummary } from "./summary";

/** Every route in the app. Each area owns the routes listed under it in AGENTS.md. */
export const ROUTES = {
  home: "/",
  demo: "/demo",
  recap: "/recap",
  privacy: "/privacy",
  /** In-app browser step shown before connecting. */
  openInBrowser: "/open",
  share: (id: string) => `/s/${id}`,
  /** The challenge page for one card: "Can you beat this?" */
  vs: (id: string) => `/vs/${id}`,
  /** Two cards head to head. `a` is the challenger, `b` the person who answered. */
  vsResult: (a: string, b: string) => `/vs/${a}/${b}`,
  /** GET. The head-to-head link-preview image. */
  vsImage: (a: string, b: string) => `/vs/${a}/${b}/image`,
  api: {
    /** GET. Starts OAuth; redirects to SnapTrade. */
    authStart: "/api/auth/start",
    /** GET. OAuth redirect URI. Ends on /recap, or / with ?connect=cancelled. */
    authCallback: "/api/auth/callback",
    /** GET -> RecapResponse. Each call may advance the build, so the client polls it. */
    recap: "/api/recap",
    /** POST -> RecapResponse. Discards the stored summary and builds again. */
    recapRebuild: "/api/recap/rebuild",
    /** POST. Deletes the summary and share card, revokes the grant, clears the session. */
    sessionDelete: "/api/session/delete",
    /** POST ShareRequest -> ShareResponse. Creates or updates this session's card. */
    share: "/api/share",
    shareImage: (id: string, size: ShareImageSize) => `/api/share/${id}/image?size=${size}`,
  },
} as const;

export type RecapResponse =
  | { state: "unauthenticated" }
  | { state: "no-accounts"; paperOnly: boolean }
  /** Still waiting on the brokerage's first sync. `summary` is the holdings-first partial, when there is one. */
  | { state: "building"; summary: RecapSummary | null; retryAfterMs: number }
  /** Final for now. `summary.status` is "history-pending" when the 60-second cap was hit. */
  | { state: "ready"; summary: RecapSummary }
  | { state: "error"; message: string };

export interface ShareRequest {
  showDollars: boolean;
  /** The design and palette the public image is drawn in. Left out, the card keeps the ones it has. */
  design?: ShareDesign;
  palette?: SharePalette;
  /** The optional name on the card. An empty string removes it; left out, the card keeps the one it has. */
  name?: string;
}

export interface ShareResponse {
  card: ShareCard;
  /** Absolute URL of the public share page. */
  url: string;
}

/** First-party cookie names. Only the session cookie is httpOnly and encrypted. */
export const COOKIES = {
  session: "pr_session",
  /** Channel from `?ref=`, kept for the session. */
  ref: "pr_ref",
  /** JSON `QuizAnswers` from the quiz on the loading screen. */
  quiz: "pr_quiz",
  /** The public id of the Share Card this browser was challenged by on /vs. Not httpOnly: the end panel reads it. */
  vs: "pr_vs",
} as const;

export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export const FUNNEL_EVENTS = [
  "visit",
  "quiz_finished",
  "connect_clicked",
  "oauth_success",
  "oauth_cancelled",
  "real_account_present",
  "recap_finished",
  "shared",
  /** A challenge page was opened. */
  "challenge_opened",
  /** A challenged person finished their recap and opened the head to head. */
  "challenge_finished",
] as const;

export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];
export type EventProps = Record<string, string | number | boolean | null>;
