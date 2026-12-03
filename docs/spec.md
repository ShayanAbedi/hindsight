# v1 spec

Decisions settled with the owner on 2026-11-28. Where this differs from [handoff.md](./handoff.md), this file wins. Vocabulary is in [GLOSSARY.md](../GLOSSARY.md).

## Rules that bind everything

- Never pay, reward or incentivize connecting. No giveaways.
- Don't call it "Wrapped" or use Spotify's look. No real people's likenesses or names, no company logos. Tickers and plain-text facts are fine. The one exception is SnapTrade's own "Powered by SnapTrade" badge on the landing page.
- No returns or performance numbers, and no "beat the S&P" (considered and dropped for now). No currency conversion.
- Comparison with other people happens in one place only, the rank described under "Ranking", and it is never unflattering.
- Every number shown must be true for the data we have. When unsure, leave the slide out.
- Never show account numbers, account names or the brokerage name.
- Attribution: the owner's name and a link to their site. Make no claim of independence from SnapTrade.
- The landing page carries a visible, followable "Powered by SnapTrade" link (`APP.snaptradeLinkUrl`) twice: SnapTrade's badge at the top right of the header, embedded from `snaptrade.com/brand` as that page asks, and a text link in the footer.

## Data

- OAuth: authorization code with PKCE S256, confidential client (`client_secret_basic`), `scope=read`. Endpoints come from `https://api.snaptrade.com/.well-known/oauth-authorization-server`. Refresh tokens rotate and allow one refresh at a time; `invalid_grant` means re-authorize.
- Tokens live only in the encrypted httpOnly session cookie. All SnapTrade calls for a session run through one server job, so a refresh never runs twice in parallel.
- `GET /accounts/all`, `GET /accounts/{id}/positions/all`, `GET /accounts/{id}/transactions` with `startDate=2026-01-01`, `endDate`, a `type` filter for the types we use, `limit=1000`, paged by `offset`. The activities endpoint is deprecated; use transactions.
- Rate limit: 10 requests per minute per account, shared across endpoints. Honour `Retry-After`.
- Paper accounts (`is_paper`) are left out of a recap that has a real account, and the recap says so. A grant with paper accounts only gets a paper recap: built from the paper accounts by the same rules (where the rules below say "real account", read the paper accounts), labelled "Paper recap" in the end notes, never ranked and never counted as a real account (`real_account_present` is not sent). Real and paper never mix; the reason is in ADR 0008. A 403 on history skips that account and says so.
- Waiting: the build waits only for a person whose every account is silent. An account's first history sync is *done* when `sync_status.transactions.initial_sync_completed` is true or `last_successful_sync` is set, *unreported* when the brokerage sends no transaction sync status (the fields are optional), and *syncing* when the flag is false and no sync has finished. A *silent* account is a syncing one with no transactions that is not refused them. The first step pulls everything, history included. If no account is silent the recap is built at once, marked `history-pending` when a syncing account's history may still be filling in. If some accounts are silent and others are not, the recap is built at once without waiting: each silent account is marked `historySilent`, named in the end notes as an account with no trade history to pull, and does not count as missing history, so it neither marks the recap pending nor removes the sections that need complete history. Only when every real account is silent does the build wait: it checks the accounts list every 10 seconds, pulls again as soon as an account is no longer syncing, and at 60 seconds builds from what there is, marked `history-pending`. A `history-pending` recap offers a rebuild, which works for the 7-day session. A rebuild after a finished build never waits: it pulls once and answers. Each decision writes one line to the server log with sync states, account statuses and transaction counts, never an id.
- Stored server-side: the Recap Summary (7-day expiry) and the Share Card (until deleted). Delete-my-data removes both, revokes the grant and clears the session.
- Where it is stored is a setting, behind one store interface (`src/lib/store/`): Postgres on Neon when `DATABASE_URL` is set (tables in `neon/schema.sql`), Supabase when its URL and key are set (`supabase/migrations/`), otherwise the server's memory, which is for development only. The Postgres driver clears expired summaries whenever it writes one, so the 7-day expiry needs no scheduled job. Its tests run the real schema file in an in-process Postgres.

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

The story in `SLIDE_ORDER`. A slide is listed only when its section applies.

A slide says one thing: a headline or one large figure, at most one chart, and two or three supporting lines, set large and centred in the screen. Nothing is explained in small print: no legends, no notes that a figure is private or that trader age is only for fun. On a slide that fills a Trader Card line, only that line shows, at the foot; the whole card appears on the finale.

| Slide | Content | Fills on the card | Applies when |
|---|---|---|---|
| opener | "Your 2026" (or "since <date>"). With trades: "How many trades do you think you made?", three choices to tap | Activity, for a holdings recap | always |
| holdings | Position count, the weights as one bar, the top three positions; dividends as a rhythm ("a payout every 9 days") | Income (and Loyalty in a holdings recap) | has holdings |
| etf-lookthrough | "One ticker, about N companies" | Range, in a holdings recap | holds one broad ETF from the verified table |
| allocation | The largest asset type and its share, then up to three types | | holdings mode |
| trade-count | The real count against their guess, "one every N market days", the calendar of trade days (a bar on each day with a trade, nothing else marked) | Activity | trades mode |
| ticker-race | Their top five tickers changing places month by month until one wins | Range | 2+ tickers traded |
| top-ticker | One ticker's year: first and last trade on a line, its trades and share of all trades, round trips | Loyalty | trades mode |
| holding-time | Typical hold, fastest exit, longest hold | Patience | trades mode |
| options | The count, calls vs puts, and one line: the ticker they were mostly on and same-week expiries | | has options trades |
| worst-days | The year's five worst days for the S&P 500, each marked bought, sold or sat out; quiz receipt for Nov 5 | Nerve | history complete and at least one of the five inside coverage |
| listings | SPCX and ANT: one sentence each (day-one trade, trades in all, still holds); quiz receipts | | traded or holds either |
| held-through | Sold nothing from Oct 6 to Nov 20 | Nerve and Patience, in a holdings recap | coverage includes the window, zero sells in it, has holdings |
| clock | The weekday they trade most as five bars, and one line with its share and the busiest hour where the brokerage gives times | | 10+ trades |
| halves | First half against second half: trades and tickers, and one line on tickers new after June | | coverage includes both halves, trades in each |
| awards | One to three small prizes from their own year (Fastest Exit, Most Returned To, Longest Silence, Never Sold) | | at least one award |
| trader-age | One playful number, 18 to 80, with the two or three facts it comes from | | always |
| finale | The finished Trader Card, the archetype, the roast, and the rank when there is one | whatever is still blank | always |

- The guess: tapping a choice is the answer, so the story moves on by itself about half a second later. If nobody taps within the slide's time, the story moves on and the next slide shows the count without the comparison.
- "Did nothing" on a worst day is a result, not a reason to skip.
- A claim that something did not happen is made only when history is complete.

### The lead-in

Every slide opens with a lead-in: two short lines shown one at a time, about a second each, before the slide's content (three on trade-count, worst-days, trader-age and the finale). "The market had five ugly days." / "Really ugly." / "Here's what you did on each." Then the reveal.

- A line sets the reveal up and never gives it away: no figure, no ticker, no dollar amount.
- A line is true for this person. Where a slide plays in both modes, or its wording depends on a count, the line is picked from the summary (a holdings recap is never told it traded).
- A line is at most 34 characters, so it sets in two lines of the headline face.
- All the copy is in one table, `src/components/looks/plate/leadins.ts`, and its test holds these rules.
- Timing: a slide's time on screen is its lead-in plus its content. The content's own clock starts at zero when the lead-in ends. The progress bar covers both.
- A tap forward during a lead-in cuts to the reveal; the next tap moves on. Going back, and escape to the finale, land on a slide's reveal, never its lead-in. Auto-advance and "watch again" play lead-ins.
- Hold pauses a lead-in mid-line. Under `prefers-reduced-motion` there is no lead-in.
- With lead-ins, the active trader's sample recap runs about 2 min 20 s and the one-fund holder's about 1 min 30 s; a trades recap stays under 2 min 45 s.

## The Trader Card

- The thing the story builds. Six lines, each a score from 0 to 99 with the fact behind it: Activity, Nerve, Patience, Loyalty, Range, Income.
- Each line names the slide that explains it. As that slide plays, its line fills in; the finale shows the card complete, and the card is the Share Card.
- Scores sit on fixed scales that do not depend on other people, so two friends' cards can be compared line by line and a card never changes because someone else connected.
- Scores come from counts, shares, dates and durations only, never a dollar amount.
- Trader age is a joke number and reads as one: the slide says what it is based on.

## Ranking

- Each recap gets a number in order of arrival. It is kept so the rank can count recaps, and is not shown anywhere: not on the card, the finale or a share image.
- Below 50 recaps nobody is ranked. From 50, a person sees the one score they rank best on, in bands (top 1, 5, 10, 25 or 50 percent), with the count it was measured against: "top 10% for Nerve, among 212 recaps". Outside the top half, no rank is shown.
- The Share Card keeps the rank and count from the moment it was made.
- Behind it: one anonymous row per recap holding the six scores and the arrival number. No identity, no dollar amounts. Rows are kept until the season ends, longer than the 7-day summary; delete-my-data removes the person's row while their session lasts.
- Paper accounts and the demo are never counted: a paper recap leaves no row and shows no rank.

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
- A roast has to be true, and the check holds what it can settle: every number, month and weekday in it must be one the model was given, and anything it says about the worst days (bought, sold or sat out, and on how many) must match the stats. "The worst days" with no count is read as all of them. A mention of the worst days that makes no claim the check can read is turned down, and the template is used.

## Market facts

- One table (`src/lib/moments`). A slide prints a row's fact only when it is verified against daily closes from a market data source. Rounded forms ("about $161", "up 19%").
- Anything resting on a single news source is left out, as are Bitcoin and meme-stock episodes.
- The NVDA November story is told with dates and price moves only.

## Recap player

- Phone-first 9:16 stories player: segmented progress bars, tap right and left, hold to pause, keyboard support, `prefers-reduced-motion` respected.
- One clock drives progress bars, count-ups and reveals, so pause and resume cannot drift.
- Look: the Plate Index (see "The look").
- The story shows no dollar amounts. Private figures stay in the summary and are not drawn on any slide.

### Music

- Three instrumental loops and Off: Lo-fi, House, Classical. They are static files in `public/audio/` (how they were made is in its README); nothing is fetched from a music service at run time.
- The track shown as chosen is the one that plays (the default is House). The loading screen and the player both ask the browser to start it when they open; where the browser refuses because nothing on the page has been tapped yet, it starts on the first tap or key press anywhere on the page. Picking a track on the loading screen switches at once, and the music carries on into the recap.
- A pill in the full-screen player's chrome shows the track and moves to the next choice on each tap. If the chosen track is silent because the browser has not let it start, the first tap on the pill plays that track instead of moving past it.
- Music pauses while the tab is in the background and stops when the person leaves the player. The choice is remembered in the browser (`localStorage`, key `pr_music`); it holds a track name and nothing else.

## The look

- The app has one look, Plate Index: a light ground, serif titles, a visible six-column hairline grid, numbered catalogue entries, mono data, and one colour, blue (`#1F3BDB`).
- A slide spends the blue on one thing: its headline figure (the hero number or ticker and its unit, the italic words of a headline sentence, or the archetype's name on the finale) and that same figure where the slide's graphic draws it (the winning line, the busiest bar, the marker on a ruler). A small blue square sits beside every slide's label, the rule above a slide's first row of figures is blue, and the Trader Card line a slide fills keeps its blue mark and bar. Everything else is ink on cream; no slide changes its ground.
- The look supplies its own slides, player chrome, landing page and share images, and sets the colour and font tokens every other page uses (`src/components/looks/plate/`, `src/lib/share/looks/plate.tsx`).
- The app is called Hindsight (`APP.name`). Its mark is a rear-view mirror with the road behind in it, the owner's drawing, in one colour: ink on cream, cream on a dark ground. It is drawn once in `src/components/brand/mark.ts` and used by the logo, the icons and the share images. The logo is the mirror standing on the baseline of the name, which is set in the serif's italic; it heads the landing page, the loading screen, the head-to-head pages, the privacy page and the non-player states of `/recap`. Share images draw the same logo in the palette's ink; the serif's italic file is shipped with them for the wordmark alone. The icons are `src/app/icon.svg` and `favicon.ico` (16, 32 and 48 px, made from the SVG), both without the lane marks, which blur at that size, and a 180 px home-screen icon drawn by `src/app/apple-icon.tsx`: the mark on the cream ground.
- A dark version is planned for v2. The look sits behind `data-look` on `<html>` and its own token file so a second set of tokens can be added without touching the components.

## Sharing

- The Share Card is the finished Trader Card: the archetype, the roast, the six scored lines, trader age, top three tickers, the rank when there is one, the app's address, and the coverage stamp when it applies. It never shows a dollar amount, so there is no dollars toggle.
- Four designs draw the same card: Plate (the catalogue entry, the default), Poster (the archetype name as large as it fits, three facts at the foot), Index (a grid of tiles: the count, the top ticker, trader age, the best score, the standing, the six bars) and Slip (the year itemised in the mono on a slip of paper). No design shows a dollar amount, and each draws a holdings card, a card with no rank and a card with no Trader Card.
- Five palettes recolour any design: Paper (the default), Ink, Blue, Moss and Ochre (`src/lib/share/looks/plate/palettes.ts`). In every palette the text is at least 4.5:1 against what it sits on and the bars at least 3:1; a test computes it.
- Three images from the same card in the chosen design and palette: 9:16 (1080x1920), 1:1 (1080x1080) and a 1200x630 link preview.
- Confetti: when the end screen appears, one burst rises from the two bottom corners in the palettes' colours and falls away in about four seconds. It takes no taps, is hidden from screen readers and does not run under `prefers-reduced-motion`.
- The end of the recap is the share panel: the four designs side by side to swipe through (arrows and dots where there is no touch), five palette swatches, the 9:16 or 1:1 choice, then Share (the Web Share API with the image file, on phones), Save image and Copy link. The image on screen can be pressed and held to save it where sharing and downloads are blocked.
- One card per session. The design, the palette and an optional name are the person's choices: they are stored on the card, the share page and its link preview use them, and a second visit to the panel starts from them. Rebuilding updates the same link.
- The name is optional and typed by the person: letters, digits, spaces and `. _ -`, 20 characters at most, trimmed, checked on the server. It appears on the share page and in a head to head; a card without one goes by its archetype.
- The share page shows the card, "Make yours" (which links to `/?ref=share`) and "Can you beat this card?" (which links to the challenge page).

## Vs a friend

- Two Share Cards can be put head to head. On each of the six scores the higher one takes the line; equal scores are a draw and count for neither. The tally is lines won, such as "4–2", and the card with more lines takes it. It compares scores only, never a dollar amount, and the page says the scores describe how someone traded and are not a grade.
- Starting one: under the share panel, "Vs a friend" takes the optional name and a "Challenge a friend" button that shares or copies `/vs/{id}` with "Can you beat my 2026?". Under the button it then says what happened ("Challenge link copied"), shows the link in a field to copy by hand, and lists the three steps that follow: send it, the friend unwraps their own 2026, the friend lands on the result with a button to send it back.
- The challenge page `/vs/{id}` reads "Head to head · 2026" and "Can you beat {name or archetype}?", with the connect button, the card to beat, and a field to paste the link of a card already made. Pressing connect there sets the `pr_vs` cookie to that card's id for 7 days. The card's owner sees the page as their challenge link, with a copy button in place of the connect button.
- Finishing one: at the end of the challenged person's recap the share panel opens with "You were challenged". Its button makes their card, clears the cookie and opens the result.
- The result page `/vs/{a}/{b}` shows the two cards side by side, the six lines with the winner of each in blue, the tally large, and who took it. The two people get "Share the result" and "Challenge someone else"; anyone else gets the connect button, as a challenge to the winner. It has its own 1200x630 link-preview image.
- A missing, deleted or uncomparable card (one made before the Trader Card) gives a plain page saying it is gone, never an error.
- Nothing is offered for connecting or for winning. The demo explains the head to head but creates no link.

## Landing, connect, quiz

- The landing page's first screen is the headline, one sentence, the connect button, a "Watch a demo" link to `/demo`, and one line saying it is read-only, that we never see the brokerage password, and that everything can be deleted. The button must be visible without scrolling on a small phone.
- Every connect button carries the same label, `CTA_LABEL` in `src/lib/config.ts` ("Unwrap 2026").
- Below the first screen, in order: the head-to-head teaser, what the app can see with a second connect button, and the footer. Two figures fill the right side, both drawn from the sample people in `src/lib/demo` and both labelled as samples: beside the headline, on wide windows only, a sample year as a calendar (a mark on each day with a trade, the year's five worst days in blue, and three counts); beside the head-to-head teaser, at every width, two sample Trader Cards compared score by score, the higher score in blue. Neither figure shows a real person's numbers, a dollar amount or a brokerage's name. The sample recap is not embedded on the landing page; the "Watch a demo" link leads to it on `/demo`. The footer carries the SnapTrade link and the privacy link and nothing else. Sections open on their title alone: the landing page has no numbered "No. 01" labels.

### Before the recap plays

- Loading: until the whole recap is built, one screen walks through four steps (reading your accounts, counting your trades, finding your five worst days, scoring your card), about a second each, with a grid of 52 squares lighting up a quarter per step, and the music choice at the foot. It shows "Step 2 of 4", never a percentage. The walk-through plays once even when the recap is ready at once; a reload in the same tab skips it. If the server is still building after the last step, the screen gives the wait to the quiz; someone who has answered it before, or skips it, sees a line saying the brokerage is still sending history.
- Quiz: optional, and only offered during that longer wait. "Call your shots first.": three questions, one per `QUIZ_MOMENTS` (SPCX's listing, Nov 5, ANT's listing: the moments a slide can print a receipt for), each answered bought, sold, held or wasn't watching, one tap each, with a link to skip. Untouched, it never holds the recap: the recap plays the moment it is built. Once a question is answered, the recap waits for the last answer or the skip link, which then reads "Skip to my recap". If the build is still running after the last answer, the screen shows a guessed archetype, labelled as a guess. Answers are kept in the `pr_quiz` cookie.
- Receipts use the latest answers. The build records, for each moment, which answers the trades bear out (`quizKey`), and the page stamps the receipt from the answers it has when the recap plays, so an answer given after the build began still counts (`withQuizAnswers` in `src/lib/stats/quiz.ts`).
- Then the recap plays. There is no screen in between and, for someone who has not started the quiz, nothing to tap.
- Nothing partial is shown. `/api/recap` may still send a holdings-first summary while it builds; the page ignores it and waits for the full recap.
- In-app browsers (Instagram, TikTok, Facebook): the connect click leads to an "Open in your browser" step that carries `ref` and, for someone taking up a challenge, the challenger's card id, so they land back on the challenge page in their real browser; a direct handoff on Android, menu instructions and copy-link on iOS, and a "continue here anyway" link.
- Approved with nothing usable (no investment account on the grant): an empty state with a link to connect in SnapTrade and a rebuild button. Paper only is not this state: it plays a paper recap.
- A cancelled or denied OAuth returns to the landing page with a plain message.
- The recap offers an honest "add your other brokerage for the full picture, then rebuild" prompt.

## Demo

`/demo` with two synthetic people, an active trader and a holdings-only person. It has nothing to load, so it opens on a start screen: the year, "A sample year in the market.", which sample this is with a link to switch, the music choice and one button, "Play it". A small "sample data" label on the finale only. Share buttons work for screen recording but create no public link. The demo ends on "That was a sample year. What did you do on Nov 5?".

## Measurement

- PostHog (the owner's personal project), cookieless, no session recording.
- `ref` from the URL is kept for the session and attached to every event in `FUNNEL_EVENTS`. `oauth_success`, `real_account_present` and `shared` are sent from the server.

## Privacy

A short privacy page naming the owner as operator with a contact email, what is stored and for how long, and the delete-my-data action.

## Cut order

If time runs short, cut in this order: etf-lookthrough, the quiz (receipts fall back to plain slides), couldnt-quit and autopilot. Sharing is never cut.
