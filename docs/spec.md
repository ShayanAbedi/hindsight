# v1 spec

Decisions settled with the owner on 2026-11-28. Where this differs from [handoff.md](./handoff.md), this file wins. Vocabulary is in [GLOSSARY.md](../GLOSSARY.md).

## Rules that bind everything

- Never pay, reward or incentivize connecting. No giveaways.
- Don't call it "Wrapped" or use Spotify's look. No real people's likenesses or names, no company logos. Tickers and plain-text facts are fine.
- No returns or performance numbers. No comparisons against other people. No currency conversion.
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

In `SLIDE_ORDER`; a slide is listed only when its section applies. Most people see 10 to 13.

| Slide | Content | Applies when |
|---|---|---|
| opener | "Your 2026", or "since <date>"; rookie variant anchored to the first moment after they started | always |
| holdings | Position count, top positions, biggest position by weight | has holdings |
| etf-lookthrough | "One ticker, about N companies" | holds one broad ETF from the verified table |
| allocation | Split by asset type | holdings mode |
| trade-count | Trades, buys, sells, tickers traded | trades mode |
| year-picture | Calendar of trade days; busiest month and day | trades mode |
| top-tickers | Top five countdown | 2+ tickers traded |
| couldnt-quit | Most round trips; fastest flip | at least one buy then sell of a ticker |
| biggest-buy | Ticker and date; amount is private | has a buy in the dominant currency |
| options | Calls vs puts, sold-to-open share, same-week expiries | has options trades |
| nov5 | What they did on the worst day; quiz receipt | coverage includes Nov 5 |
| nov23 | What they did on the best day; quiz receipt | coverage includes Nov 23 |
| listings | SPCX and ANT: day-one trade, first action, still holds; quiz receipts | traded or holds either |
| autopilot | Recurring buys of one ticker | 4+ buys at a regular cadence |
| held-through | Sold nothing from Oct 6 to Nov 20 | coverage includes the window, zero sells in it, has holdings |
| dividends | Payments, payers, "a payout every N days"; total is private | has dividends |
| fees | "At least $X"; private | fees above zero |
| finale | Archetype and roast | always |

"Did nothing" is a result on nov5 and nov23, not a reason to skip.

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

## The piece

- Every person gets one piece: an artwork on a 6x6 grid, cut into one tile per story slide between the opener and the finale. Each tile holds a small drawing made from that slide's own numbers (`src/lib/piece`).
- The layout of the tiles and every mark come from the person's Recap Summary, so no two pieces are alike and the same summary always gives the same piece.
- The opener shows the empty frame. Each slide reveals its tile and a small thumbnail shows the piece so far. The finale shows the whole piece, titled with the archetype, and it is the hero of the Share Card.
- The piece carries exactly one accent mark. It is drawn from counts, shares and dates only, never a dollar amount.

## Looks (while choosing)

- The app carries three looks: Trading Floor (the first build), Plate Index and After Hours. A cookie (`pr_look`) says which one a browser sees; `/api/look?set=<look>&to=<path>` sets it, and a small switcher sits in the corner of every page.
- A look supplies its own slides, player chrome, landing page and share images, and remaps the colour and font tokens for everything else. Whatever a look does not supply falls back to Trading Floor.
- A Share Card remembers the look it was made in.
- Before launch: keep one look, and remove the switcher and the others.

## Sharing

- The Share Card: archetype, roast, trade count, top three tickers, busiest month, the app's address, the coverage stamp when it applies. With dollars opted in: biggest buy and dividends.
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
