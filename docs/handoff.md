# Build: a "year in investing" recap app on SnapTrade Personal OAuth

## Goal

Build, from scratch, a web app that turns a person's 2026 brokerage activity into a short, shareable, story-style recap (think Spotify Wrapped, but for your portfolio). Ship v1 to production by **Thursday, December 3, 2026**. It has to be good enough that strangers connect a real brokerage account and share the result.

Context: this is my entry in SnapTrade's internal "Personal Challenge" hackathon, which closes **December 31, 2026, 11:59 PM Pacific**. Success is measured in real people, not SnapTrade employees, who connect a real-money (non-paper) brokerage account through the app's OAuth. My working target is 30+ outside connections in the first week after launch. Optimize for: fast first impression, a recap worth posting, and an easy share. December timing is the whole point, so ship v1 on time rather than adding features.

## SnapTrade integration

- **OAuth:** authorization code flow with PKCE (S256), as a confidential client (`client_secret_basic` on the token exchange), `scope=read`. Read the endpoints from the issuer's `/.well-known/oauth-authorization-server` document. Refresh tokens rotate, so store the new refresh token on every refresh.
- **Data:** list accounts, then pull holdings and activities per account. Page activities by offset and limit over a date range. Some accounts return 403 for history: skip those and say so on screen rather than failing.
- Read SnapTrade's API docs for exact paths and response shapes. I'll create a production OAuth app and give you the client ID and secret through env vars.

## What the data looks like (measured on production, Nov 25)

From a sample of 250 recent SnapTrade Personal connections:
- 79% have at least one 2026 buy or sell, 71% have five or more.
- 80% have activity going back to before mid-February.
- For 90% of those with activity, the first records were available within about 2.3 minutes of connecting. Still, assume history can arrive late or partially: show a short "pulling your year" state, poll, and build the recap from what's there.
- About 21% won't have a 2026 trade. They need a recap made from holdings (what you own, biggest positions, allocation, dividends received) instead of a "quiet year" dead end.

## v1 scope (ship by Dec 3)

1. **Landing page that works before connecting.** A short "How did you play 2026?" quiz or teaser built on the year's big market moments, ending in "Connect to see your real answer." This is the entry for social traffic; most visitors won't connect on first sight.
2. **Connect** through SnapTrade OAuth, read-only. Explain in one line that it's read-only and that we never see or store brokerage passwords.
3. **The recap.** Phone-first, 9:16, 10–15 slides in an Instagram-stories player: tap right/left to move, hold to pause, keyboard support, and `prefers-reduced-motion` respected. Drive all timing (progress bars, count-ups, reveals) from one clock so pause and resume can't fall out of sync. Skip slides that don't apply to the person.
   - Trades, tickers, busiest month and day, top tickers countdown, biggest buy, dividends, fees, options.
   - Personal "moments of 2026" slides: did they trade SpaceX (SPCX), Anthropic (ANT), NVIDIA, and when. Facts to verify against a market data source before shipping: SpaceX listed June 12 at $135 and closed about $161 on day one; Anthropic listed Nov 19 at $83, opened at $111.50 and closed at $97.17.
   - Finale: an AI-written roast of their year plus a trader archetype (for example "The Theta Farmer", "The Loyalist", "Diamond Hands"). Send the model numbers only, never account details. Give it a time budget of a few seconds and fall back to a template line, so the slide can never fail or hang.
   - Holdings-based version for people without trades.
   - Exclude transfers and cash sweeps from trade stats, and handle mixed currencies explicitly.
4. **Sharing, the most important feature.**
   - Generate a 9:16 story image and a 1:1 square image of the finale card.
   - Web Share API on mobile, download on desktop.
   - A public share link with a proper Open Graph preview image.
   - Dollar amounts hidden by default (show counts, percentages, tickers, archetype), with an opt-in toggle. Never show account numbers or the brokerage login.
   - The shared page shows only the card plus "Make yours".
5. **"Send it to one friend"** prompt after the recap, using the same share link.
6. **Demo mode** with realistic synthetic data and no login, for screen-recording marketing videos.
7. **Measurement.** Per-channel links (`?ref=tiktok`, `reddit`, `creator-<name>`, and so on) and a funnel of: visit → quiz finished → connect clicked → OAuth success → recap finished → shared. Use privacy-friendly analytics. I need to read this per channel daily.
8. **Directory requirement.** The public page the App Directory links to must show a visible, followable link to `https://snaptrade.com` (for example a "Powered by SnapTrade" footer link). This is required for listing.
9. **Privacy basics.** Tokens server-side and encrypted (for example an encrypted httpOnly session cookie), minimal stored data, a disconnect / delete-my-data action, and a short privacy page.

## Out of scope for v1

- **Returns or performance numbers.** A wrong number destroys trust, so leave them out unless you can compute them correctly from the data. If you think it can be done reliably, propose it with the method after v1 ships.
- **Comparisons against other users.** Compare people with their own numbers (for example month over month), not with a population.
- **Anything that keeps people coming back** (accounts, streaks, notifications) until v1 is live.
- **New features beyond the list above.** After v1 ships, propose your top three candidate features with one line each on why they'd bring or keep users. Don't build them until I pick. Ideas I'm open to: compare with friends without showing balances, a "what if you'd bought at the IPO" calculator for the year's big listings, and a monthly mini-recap.

## Rules this must follow (from the competition and the company)

- SnapTrade OAuth must be a meaningful part of the product, and the app must be publicly accessible.
- **Never pay, reward or incentivize people for connecting an account.** No "connect to win" giveaways.
- Paper or sandbox accounts don't count. Don't build anything that inflates connections.
- Don't mislead users or misrepresent the product.
- **Don't email or message SnapTrade's existing customers or users.** The company ruled this out.
- Branding: don't call it "Wrapped" or use Spotify's look, and don't use real people's likenesses or company logos (no Jensen Huang photos, no NVIDIA or Anthropic logos). Tickers and plain-text facts are fine.

## Tech

Your choice. Next.js (App Router) with TypeScript on Vercel is a quick default. Mobile performance matters because most traffic will come from TikTok and Instagram in-app browsers. Test the full flow inside those in-app browsers (OAuth redirects in in-app browsers are a common failure point).

## How to work (five days to Dec 3)

- Day 1: repo, OAuth plus data pull end to end with my account on localhost, and the stats engine with tests.
- Day 2: recap player, slides and holdings fallback.
- Day 3: share images, share links with OG previews, roast.
- Day 4: landing quiz, demo mode, analytics, deploy.
- Day 5: test on a real phone inside the Instagram and TikTok in-app browsers, then fix issues.

If the schedule slips, cut from the bottom of the v1 list (demo mode, the quiz) before cutting sharing.

Write tests for the stats and share-image code. Tell me plainly what you verified on a real device and what you didn't.

## Things I handle, not you

Confirming eligibility with the organizer, production API access, the App Directory listing, registering the client ID for the leaderboard, the app name, and marketing. If you're blocked on any of these, stop and tell me what you need.

## What to send back

The production URL, the repo, what each v1 item does (with screenshots of the recap, the share image and the landing page), what you tested and on which devices, known gaps, and your three proposed next features.
