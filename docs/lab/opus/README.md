# Design lab: opus

Ten candidate visual identities for the app, each shown on the same six screens with the same sample year (`getDemoSummary("trader")`): landing hero, trade count, year picture, Nov 5, finale and the 9:16 share card.

Live pages: `/lab/opus` (index) and `/lab/opus/v01` to `/lab/opus/v10`. Code: `src/app/lab/opus/`. Each `vNN/` folder is self-contained (fonts, screens, styles and its own copy of `content.ts`); only `page.tsx` uses the shared lab gallery in `_lab/`.

Screenshots (`v01.png` to `v10.png`) are the full gallery page at 1600px wide, captured from a production build in headless Chrome with reduced motion forced, so they show the still state.

| Id | Name | Ground | Volume | Type | Concept |
|---|---|---|---|---|---|
| v01 | Till Receipt | light | quiet | Rubik Mono One + Courier Prime | Your year printed on a shop receipt: thermal paper, dotted leaders, a torn edge and a barcode drawn from your trades. |
| v02 | Swiss Index | light | quiet | Inter Tight + IBM Plex Mono | A strict hairline grid where every screen states one fact, numbered like an index and marked by a single orange square. |
| v03 | Moonwatch | dark | quiet | Fraunces + DM Mono | Night-sky calm: the year as twelve moons that wax with how much you traded each month. |
| v04 | Riso Overprint | light | loud | Bricolage Grotesque + Space Mono | A two-ink risograph zine: fluorescent pink printed under blue, slightly out of register, with halftone dots everywhere. |
| v05 | Tomato Press | colour | loud | Anton + Work Sans | Poster type at full volume: a tomato-red ground and numerals so big they run off the edge of the screen. |
| v06 | High Score | dark | loud | Press Start 2P + VT323 | Your year as an arcade run: pixel type, CRT scanlines, lives for progress and your archetype on the high-score table. |
| v07 | Blueprint Sheet | colour | balanced | Chakra Petch + Share Tech Mono | A technical drawing of your year: cobalt drafting paper, white linework and dimension callouts measuring every number. |
| v08 | Late Edition | light | balanced | Playfair Display + Libre Franklin | A broadsheet front page for your year: masthead, column rules and headlines that report what you did. |
| v09 | Contour Field | dark | balanced | Syne + Azeret Mono | Your year as terrain: contour lines drawn from monthly trade counts, with the busiest month as the summit. |
| v10 | Velvet Deco | dark | loud | DM Serif Display + Jost | A members'-club statement in burgundy and gold: Art Deco sunbursts, stepped frames and engraved numerals. |

Notes for whoever lifts a winner out:

- Screens are laid out in px for a 390px-wide frame (844 tall for slides, 693 for the card). The real player and the share image renderer size in container units, so the chosen version needs its sizes converted.
- The share card address prints `appAddress()`, which is `localhost:3000` until `APP_URL` is set.
- CSS modules do not work in this repo (the Turbopack Tailwind rule for `*.css` swallows them), so each version uses a plain stylesheet with every rule scoped under its `.vNN` class.
