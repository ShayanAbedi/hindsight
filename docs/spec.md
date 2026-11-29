# v1 spec

Decisions settled with the owner on 2026-11-28. Where this differs from [handoff.md](./handoff.md), this file wins. Vocabulary is in [GLOSSARY.md](../GLOSSARY.md).

## Rules that bind everything

- Never pay, reward or incentivize connecting. No giveaways.
- Don't call it "Wrapped" or use Spotify's look. No real people's likenesses or names, no company logos. Tickers and plain-text facts are fine.
- No returns or performance numbers, and no "beat the S&P" (considered and dropped for now). No currency conversion.
- Comparison with other people happens in one place only, the rank described under "Ranking", and it is never unflattering.
- Every number shown must be true for the data we have. When unsure, leave the slide out.
- Never show account numbers, account names or the brokerage name.
- Attribution: the owner's name and a link to their site. Make no claim of independence from SnapTrade.
- The landing page footer carries a visible, followable "Powered by SnapTrade" link (`APP.snaptradeLinkUrl`).

## Data

- OAuth: authorization code with PKCE S256, confidential client (`client_secret_basic`), `scope=read`. Endpoints come from `https://api.snaptrade.com/.well-known/oauth-authorization-server`. Refresh tokens rotate and allow one refresh at a time; `invalid_grant` means re-authorize.
- Tokens live only in the encrypted httpOnly session cookie. All SnapTrade calls for a session run through one server job, so a refresh never runs twice in parallel.
- `GET /accounts/all`, `GET /accounts/{id}/positions/all`, `GET /accounts/{id}/transactions` with `startDate=2026-01-01`, `endDate`, a `type` filter for the types we use, `limit=1000`, paged by `offset`. The activities endpoint is deprecated; use transactions.
- Rate limit: 10 requests per minute per account, shared across endpoints. Honour `Retry-After`.
- Paper accounts (`is_paper`) are excluded and the recap says so. A 403 on history skips that account and says so.
- Waiting: if `sync_status.transactions.initial_sync_completed` is already true, build straight away. Otherwise show holdings slides first, check the accounts list every 10 seconds, and pull transactions once when the flag flips or at 60 seconds. At the cap the summary is `history-pending` and the recap offers a rebuild, which works for the 7-day session.
- Stored server-side: the Recap Summary (7-day expiry) and the Share Card (until deleted). Delete-my-data removes both, revokes the grant and clears the session.

### Open facts to measure with a real account

Access token lifetime; whether the sync flag on the accounts list updates live (fallback: two transaction pulls at about 20 and 60 seconds); whether a bearer token works on transactions without `userId`/`userSecret`; what a 403 on history looks like.

## Stats

- Trade: type `BUY`, `SELL`, `BUY_TO_OPEN`, `BUY_TO_CLOSE`, `SELL_TO_OPEN` or `SELL_TO_CLOSE`. Options trade: any of those on an option instrument; attributed to the underlying for ticker counts.
- Dividends: `DIVIDEND`, `SUBSTITUTE_DIVIDEND`, `STOCK_DIVIDEND`; `REI` counts as a reinvestment under dividends. Fees: `FEE` plus the `fee` field.
- Everything else is ignored: expirations, assignments, exercises, transfers, contributions, withdrawals, interest, splits, adjustments, unmapped types.
- Trade day is the New York date of the UTC timestamp; a midnight-UTC timestamp is a date-only value and is used as is.
- Coverage: start is the later of Jan 1 and the earliest first-transaction date; end is yesterday. Copy says "your 2026" unless coverage is under six months (start after June 30), then "since <date>" and the card carries a stamp. Month rankings only rank covered months.
- Currency: one recap across all real accounts. Dollar figures use the dominant currency (most trades), labelled with its code. Trades in other currencies count in counts, not sums. Crypto-priced trades stay out of dollar figures.
- Fees are a floor ("at least"); the slide is skipped at zero.
- Mode is `holdings` when there are no 2026 trades.

## Slides

The story in `SLIDE_ORDER`. A slide is listed only when its section applies. Ids marked LEGACY in the contract belong to the first build and are never listed by the new story.

| Slide | Content | Fills on the card | Applies when |
|---|---|---|---|
| opener | "Your 2026" (or "since <date>"). With trades: "How many trades do you think you made?", three choices to tap | Activity, for a holdings recap | always |
| holdings | Position count, top positions, biggest weight; dividends as a rhythm ("a payout every 9 days"), total private | Income (and Loyalty in a holdings recap) | has holdings |
| etf-lookthrough | "One ticker, about N companies" | Range, in a holdings recap | holds one broad ETF from the verified table |
| allocation | Split by asset type | | holdings mode |
| trade-count | The real count against their guess, "one every N market days", the calendar of trade days, longest run and longest silence | Activity | trades mode |
| ticker-race | Their top five tickers changing places month by month until one wins | Range | 2+ tickers traded |
| top-ticker | One ticker's year: first and last trade, buys and sells, round trips, longest gap | Loyalty | trades mode |
| holding-time | Typical hold, fastest exit, longest hold, share of buys still held | Patience | trades mode |
| options | Calls vs puts, sold-to-open share, same-week expiries | | has options trades |
| worst-days | The year's five worst days for the S&P 500, each marked bought, sold or sat out; quiz receipt for Nov 5 | Nerve | history complete and at least one of the five inside coverage |
| listings | SPCX and ANT: day-one trade, first action, still holds; quiz receipts | | traded or holds either |
| held-through | Sold nothing from Oct 6 to Nov 20 | Nerve and Patience, in a holdings recap | coverage includes the window, zero sells in it, has holdings |
| clock | The weekday they trade most, and the hour where the brokerage gives times | | 10+ trades |
| halves | First half against second half: trades, trade days, tickers, new tickers | | coverage includes both halves, trades in each |
| awards | One to three small prizes from their own year (Fastest Exit, Most Returned To, Longest Silence, Never Sold) | | at least one award |
| trader-age | One playful number, 18 to 80, with the two or three facts it comes from | | always |
| finale | The finished Trader Card, the archetype, the roast, and the rank or recap number | whatever is still blank | always |

- The guess: if nobody taps within the slide's time, the story moves on and the next slide shows the count without the comparison.
- "Did nothing" on a worst day is a result, not a reason to skip.
- A claim that something did not happen is made only when history is complete.

## The Trader Card

- The thing the story builds. Six lines, each a score from 0 to 99 with the fact behind it: Activity, Nerve, Patience, Loyalty, Range, Income.
- Each line names the slide that explains it. As that slide plays, its line fills in; the finale shows the card complete, and the card is the Share Card.
- Scores sit on fixed scales that do not depend on other people, so two friends' cards can be compared line by line and a card never changes because someone else connected.
- Scores come from counts, shares, dates and durations only, never a dollar amount.
- Trader age is a joke number and reads as one: the slide says what it is based on.

## Ranking

- Each recap gets a number in order of arrival, shown on the card as "No. 0007".
- Below 50 recaps nobody is ranked. From 50, a person sees the one score they rank best on, in bands (top 1, 5, 10, 25 or 50 percent), with the count it was measured against: "top 10% for Nerve, among 212 recaps". Outside the top half, no rank is shown.
- The Share Card keeps the rank and count from the moment it was made.
- Behind it: one anonymous row per recap holding the six scores and the arrival number. No identity, no dollar amounts. Rows are kept until the season ends, longer than the 7-day summary; delete-my-data removes the person's row while their session lasts.
- Paper accounts and the demo are never counted.

## Archetypes

Picked by tested code, first match in this order. Thresholds are tuned against real and demo data.

| Id | Name | Trigger |
|---|---|---|
| theta-gang | Theta Gang | Most trades are options sold to open |
| lotto-desk | The Lotto Desk | Most trades are options bought to open |
| ipo-tourist | The IPO Tourist | Bought SPCX or ANT on listing day |
| knife-catcher | The Knife Catcher | Outsized share of buys during Mar 30-31 or Nov 5-20 |
| human-algo | The Human Algo | 200+ trades |
| scalper | The Scalper | Most sells came within three days of the buy |
| dca-bot | The DCA Bot | Recurring buys dominate, even when they are all one ticker |
| full-port | Full Port: TICKER | One ticker is half or more of trades |
| human-etf | The Human ETF | 30+ different tickers |
| dividend-aristocrat | Dividend Aristocrat | Dividends in nine or more months, few trades |
| dry-powder | Dry Powder | Mostly cash |
| new-listing | The New Listing | Started in the second half of 2026 |
| diamond-hands | Diamond Hands | No sells; the holdings-mode default |
| retail-flow | Retail Flow | Fallback |

## Roast

- Claude Haiku 5.5, started while the recap is building, 4-second budget, then a per-archetype template. The slide can never fail or hang.
- The model receives counts, percentages, month names, tickers and the archetype. Never dollar amounts, account details or the brokerage.
- It teases behaviour (frequency, timing, loyalty, options habits). Never losses, advice, predictions, or a person's name. Output passes a length and banned-phrase check or the template is used.

## Market facts

- One table (`src/lib/moments`). A slide prints a row's fact only when it is verified against daily closes from a market data source. Rounded forms ("about $161", "up 19%").
- Anything resting on a single news source is left out, as are Bitcoin and meme-stock episodes.
- The NVDA November story is told with dates and price moves only.

## Recap player

- Phone-first 9:16 stories player: segmented progress bars, tap right and left, hold to pause, keyboard support, `prefers-reduced-motion` respected.
- One clock drives progress bars, count-ups and reveals, so pause and resume cannot drift.
- Look: `src/lib/theme.ts`. Dark ground, one loud accent per slide, very large numerals, tickers in mono, ticker-tape and count-up motion.
- Private figures show in the person's own recap.

## The look

- The app has one look, Plate Index: a light ground, serif titles, a visible six-column hairline grid, numbered catalogue entries, mono data, and one small blue mark as the only colour.
- The look supplies its own slides, player chrome, landing page and share images, and sets the colour and font tokens every other page uses (`src/components/looks/plate/`, `src/lib/share/looks/plate.tsx`).
- A dark version is planned for v2. The look sits behind `data-look` on `<html>` and its own token file so a second set of tokens can be added without touching the components.

## Sharing

- The Share Card is the finished Trader Card: the archetype, the roast, the six scored lines, trader age, top three tickers, the rank or recap number, the app's address, and the coverage stamp when it applies. It never shows a dollar amount, so there is no dollars toggle.
- Three images from the same card: 9:16 (1080x1920), 1:1 (1080x1080) and a 1200x630 link preview.
- Web Share API on mobile, download on desktop. One card per session; rebuilding or toggling dollars updates the same link.
- The share page shows only the card and "Make yours", which links to `/?ref=share`.
- After the recap: a "Send it to one friend" prompt using the same link.

## Landing, quiz, connect

- The landing page works before connecting: an auto-playing demo recap, the quiz, and the connect button with one line saying it is read-only and that we never see or store brokerage passwords.
- Quiz: five questions, one per `QUIZ_MOMENTS`, each answered bought, sold, held or wasn't watching. It ends on a guessed archetype labelled as a guess and "Connect to see your real answer". Answers are kept in the `pr_quiz` cookie so slides can show receipts.
- In-app browsers (Instagram, TikTok, Facebook): the connect click leads to an "Open in your browser" step that carries `ref`; a direct handoff on Android, menu instructions and copy-link on iOS, and a "continue here anyway" link.
- Approved with nothing usable (zero accounts, or paper only): an empty state with a link to connect in SnapTrade and a rebuild button.
- A cancelled or denied OAuth returns to the landing page with a plain message.
- The recap offers an honest "add your other brokerage for the full picture, then rebuild" prompt.

## Demo

`/demo` with two synthetic people, an active trader and a holdings-only person. A small "sample data" label on the finale only. Share buttons work for screen recording but create no public link. The demo ends on "That was a sample year. What did you do on Nov 5?".

## Measurement

- PostHog (the owner's personal project), cookieless, no session recording.
- `ref` from the URL is kept for the session and attached to every event in `FUNNEL_EVENTS`. `oauth_success`, `real_account_present` and `shared` are sent from the server.

## Privacy

A short privacy page naming the owner as operator with a contact email, what is stored and for how long, and the delete-my-data action.

## Cut order

If time runs short, cut in this order: etf-lookthrough, the quiz (receipts fall back to plain slides), couldnt-quit and autopilot. Sharing is never cut.
