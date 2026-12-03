# Hindsight

Turns a person's 2026 brokerage activity into a short, shareable, story-style recap.

## Language

### People and data

**Person**:
Someone using the app. There are no user records; a person exists only as a session.
_Avoid_: User, customer, account holder

**Session**:
One browser's signed-in state, lasting seven days. Everything stored about a person hangs off it.
_Avoid_: Login, account

**Grant**:
The read-only permission a person gives the app through SnapTrade.
_Avoid_: Connection (that word belongs to SnapTrade's link to a brokerage), authorization

**Account**:
A brokerage account visible through the grant. Never the person's sign-in to this app.

**Real account**:
An account that is not a paper account. Only real accounts feed a recap.
_Avoid_: Live account, funded account

**Silent account**:
A real account whose first history sync has never finished and which has no transactions. Beside accounts that have delivered history it is left out of the recap and named in the end notes; when every account is silent the build waits.
_Avoid_: unsynced account, pending account

**Transaction**:
One record in an account's history, of any type.
_Avoid_: Activity

**Trade**:
A transaction the person initiated to buy or sell: stock, ETF, crypto or option. Dividend reinvestments, expirations, assignments, exercises and transfers are transactions but not trades.
_Avoid_: Order, activity, execution

**Options trade**:
A trade on an option contract. It counts as a trade and is attributed to the underlying's ticker.

**Trade day**:
The New York calendar date a trade happened on.

**Holding**:
A position a person owns now.
_Avoid_: Asset, investment

**Coverage**:
The span of 2026 for which a person's history is available, from the first transaction date to yesterday.
_Avoid_: History window, date range

### The recap

**Recap**:
The sequence of slides a person watches about their own year.
_Avoid_: Wrapped, story, report

**Recap Summary**:
The aggregate numbers a recap is rendered from. Contains no individual transactions.
_Avoid_: Stats blob, results

**Trades recap**:
A recap for a person with at least one 2026 trade.

**Holdings recap**:
A recap built from holdings and dividends for a person with no 2026 trades.
_Avoid_: Quiet year, fallback recap

**Slide**:
One screen of a recap. A slide is shown only when it applies to the person.
_Avoid_: Card, page, story

**Lead-in**:
The two or three short lines a slide shows one at a time before its content, setting the reveal (the moment the content appears) up without giving it away.
_Avoid_: Intro, teaser, drum roll, beat

**Blue plate**:
A slide, or a slide's lead-in, printed the other way round: a blue ground with cream type. The lead-in that opens each chapter is one, and so is the whole finale.
_Avoid_: Dark mode, inverted slide, accent slide

**Trader Card**:
The six scored lines a recap builds, one slide at a time, and shows complete at the finale.
_Avoid_: Stat sheet, player card, profile, the piece

**Score**:
One line of the Trader Card: a number from 0 to 99 on a fixed scale, with the fact behind it.
_Avoid_: Stat, rating, attribute

**Trader age**:
A playful number derived from how a person trades. It is not their age and makes no claim to be.

**Recap number**:
A recap's place in order of arrival. Kept so the rank can count recaps; never shown.
_Avoid_: Edition, serial, id

**Rank**:
Where a person's best score stands among all recaps so far, given as a band such as "top 10%".
_Avoid_: Percentile, leaderboard, position

**Look**:
The app's complete visual identity. There is one, Plate Index; a dark version of it is planned.
_Avoid_: Theme, skin, version

**Finale**:
The last slide: the archetype and the roast.

**Archetype**:
The trader type assigned to a person from their numbers, such as Theta Gang or Diamond Hands.
_Avoid_: Persona, badge, type

**Roast**:
One or two teasing lines about a person's trading behaviour, shown on the finale.
_Avoid_: Summary, commentary

**Moment**:
A dated market event of 2026 that slides and the quiz refer to.
_Avoid_: Event, milestone

**Receipt**:
A slide's comparison of what a person answered in the quiz with what their trades show.

**Private figure**:
A dollar amount in a recap. It stays in the person's own summary: no slide and no share card design shows one.

### Sharing and growth

**Share Card**:
The public version of a person's finale: archetype, roast, counts and tickers.
_Avoid_: Share image (an image is a rendering of the card), post

**Share link**:
The public page showing one share card and "Make yours".

**Design**:
One of the four layouts a share card can be drawn in: Plate, Poster, Index, Slip. The card's content is the same in each.
_Avoid_: Style, template, theme

**Palette**:
One of the five colourings a design can take: Paper, Ink, Blue, Moss, Ochre.
_Avoid_: Theme, colourway. Not a Look: a look styles the whole app, a palette only a share card.

**Card name**:
The optional name a person types to appear on their share card and in a head to head. A card without one goes by its archetype.
_Avoid_: Username, handle

**Head to head**:
Two share cards compared score by score; the higher score takes each line and the card with more lines takes it.
_Avoid_: Battle, match. `versus` is the code's word for it.

**Challenge link**:
The page that asks a visitor to beat one share card by making their own.
_Avoid_: Invite, referral

**Tally**:
Lines won by each side of a head to head, such as "4–2". Draws count for neither.

**Quiz**:
The three questions "Call your shots first." asks on the loading screen when a recap takes longer than the loading steps to build. Optional; answered from memory before the recap plays.
_Avoid_: Teaser, survey

**Demo**:
A recap of a synthetic person, watchable without connecting.
_Avoid_: Sample, preview

**Channel**:
Where a visit came from, carried by `ref`.
_Avoid_: Source, campaign

**Funnel**:
The ordered steps from visit to shared, counted per channel.
