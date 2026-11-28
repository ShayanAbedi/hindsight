/**
 * The most-held broad ETFs and roughly how many companies each holds, for the
 * "one ticker, about N companies" slide. Each count was read from the issuer's
 * own fund page on 2026-11-28; `stated` is the figure exactly as shown, and
 * `companies` is the rounded figure a slide may print. Holdings counts include
 * a few dual share classes (GOOG/GOOGL and the like), which is why the slide
 * says "about" and the S&P 500 funds round to 500.
 *
 * Not in the table because no issuer figure could be read: RSP (Invesco page
 * renders in the browser only), SCHB and SCHX (Schwab returned HTTP 403).
 */
export interface BroadEtf {
  symbol: string;
  companies: number;
  stated: string;
  asOf: string;
  source: string;
  verified: boolean;
}

export const BROAD_ETFS: readonly BroadEtf[] = [
  { symbol: "VOO", companies: 500, stated: "506 stocks", asOf: "2026-10-31", source: "https://investor.vanguard.com/investment-products/etfs/profile/voo", verified: true },
  { symbol: "SPY", companies: 500, stated: "504 holdings", asOf: "2026-11-25", source: "https://www.ssga.com/us/en/intermediary/etfs/state-street-spdr-sp-500-etf-trust-spy", verified: true },
  { symbol: "IVV", companies: 500, stated: "505 holdings", asOf: "2026-11-25", source: "https://www.ishares.com/us/products/239726/ishares-core-sp-500-etf", verified: true },
  // SPLG was renamed SPYM; both tickers map to the same fund.
  { symbol: "SPYM", companies: 500, stated: "505 holdings", asOf: "2026-11-25", source: "https://www.ssga.com/us/en/intermediary/etfs/state-street-spdr-portfolio-sp-500-etf-spym", verified: true },
  { symbol: "SPLG", companies: 500, stated: "505 holdings (as SPYM)", asOf: "2026-11-25", source: "https://www.ssga.com/us/en/intermediary/etfs/state-street-spdr-portfolio-sp-500-etf-spym", verified: true },
  { symbol: "VTI", companies: 3500, stated: "3,511 stocks", asOf: "2026-10-31", source: "https://investor.vanguard.com/investment-products/etfs/profile/vti", verified: true },
  { symbol: "ITOT", companies: 2400, stated: "2,425 holdings", asOf: "2026-11-25", source: "https://www.ishares.com/us/products/239724/ishares-core-sp-total-us-stock-market-etf", verified: true },
  { symbol: "IWM", companies: 2000, stated: "1,965 holdings", asOf: "2026-11-25", source: "https://www.ishares.com/us/products/239710/ishares-russell-2000-etf", verified: true },
  { symbol: "VT", companies: 10000, stated: "10,158 stocks", asOf: "2026-10-31", source: "https://investor.vanguard.com/investment-products/etfs/profile/vt", verified: true },
  { symbol: "VXUS", companies: 8900, stated: "8,874 stocks", asOf: "2026-10-31", source: "https://investor.vanguard.com/investment-products/etfs/profile/vxus", verified: true },
  { symbol: "VEA", companies: 3900, stated: "3,890 stocks", asOf: "2026-10-31", source: "https://investor.vanguard.com/investment-products/etfs/profile/vea", verified: true },
  { symbol: "VWO", companies: 6500, stated: "6,495 stocks", asOf: "2026-10-31", source: "https://investor.vanguard.com/investment-products/etfs/profile/vwo", verified: true },
  // Invesco's page states "100 innovative companies" but shows no holdings statistic, so this row stays unverified.
  { symbol: "QQQ", companies: 100, stated: '"100 innovative companies" (marketing line, no date)', asOf: "", source: "https://www.invesco.com/qqq-etf/en/home.html", verified: false },
];

/** The verified row for a ticker, or null. */
export function lookupBroadEtf(symbol: string): BroadEtf | null {
  const row = BROAD_ETFS.find((e) => e.symbol === symbol.toUpperCase());
  return row && row.verified ? row : null;
}
