/** App-wide constants. */
export const APP = {
  name: process.env.NEXT_PUBLIC_APP_NAME ?? "Hindsight",
  /** Absolute origin, no trailing slash. */
  url: process.env.APP_URL ?? "http://localhost:3000",
  authorName: process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "Shayan Abedi",
  authorUrl: process.env.NEXT_PUBLIC_AUTHOR_URL ?? "https://shayanabedi.dev",
  contactEmail: process.env.CONTACT_EMAIL ?? "",
  /** Where a person adds or manages brokerage connections. */
  snaptradeDashboardUrl: process.env.NEXT_PUBLIC_SNAPTRADE_DASHBOARD_URL ?? "https://dashboard.snaptrade.com",
  /** The "Powered by SnapTrade" link, in the landing header and footer. The owner confirms the exact URL the directory listing needs. */
  snaptradeLinkUrl: process.env.NEXT_PUBLIC_SNAPTRADE_LINK_URL ?? "https://snaptrade.com",
} as const;

/** The label on every connect button. Change it here and it changes everywhere. */
export const CTA_LABEL = "Unwrap 2026";
