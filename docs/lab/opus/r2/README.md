# Design lab: opus, round 2

Five iterations on the owner's two picks from round 1, which stay unchanged as the v0s: **O-02 Swiss Index** (`/lab/opus/v02`) and **F-03 Gallery Placard** (`/lab/fable/v03`, on the other lab branch).

Live pages: `/lab/opus/r2` (index) and `/lab/opus/r2/v01` to `/lab/opus/r2/v05`. Code: `src/app/lab/opus/r2/`. Each `vNN/` folder is self-contained (fonts, screens, styles and its own `content.ts`); only `page.tsx` uses the shared lab gallery in `r2/_lab/`.

Each page shows seven screens: the six from round 1 with `getDemoSummary("trader")`, plus the finale for `getDemoSummary("holder")` (Diamond Hands, holdings only).

Screenshots (`v01.png` to `v05.png`) are the full gallery page at 1600px wide, from a production build in headless Chrome with reduced motion forced. `long-names.png` is a one-off render of every version's finale and share card with "Dividend Aristocrat" and "Full Port: NVDA" (left to right: finale and card for each name; one row per version; taken on the dev server, so the dev indicator shows).

| Id | Name | Concept | Keeps from the v0s | Changes |
|---|---|---|---|---|
| v01 | Catalogue Plate | A page of the exhibition catalogue: a numbered plate of your data on the Swiss grid, captioned in a serif. | O-02's grid, index numbers and orange square; F-03's serif titles and plate-plus-caption | Merges the two on one page; frames become flat hairline plates |
| v02 | Annual Report | Your year as a well-set annual report: statement tables, hairline charts and footnotes. | O-02's grotesk precision, index numbering, plain statements | More density (tables, charts, footnotes); hidden grid; accent is one green figure per screen |
| v03 | Wall Text | No frames: the sentence is the exhibit, with a red sale dot on the fact that matters. | F-03's wall, serif statements and placards; O-02's one-marker rule | Frames go; data becomes typographic (tally marks, a written chronology); marker becomes a red dot |
| v04 | Horizon Line | One fact per screen; a hairline of the year with a tick per trade day runs across every screen. | O-02's one fact per screen; F-03's blue | Minimum density; one grotesk family; chrome recedes to a hairline and page number; a recurring timeline |
| v05 | After Hours | The same gallery after closing: charcoal wall, frames drawn in light, one brass mark. The edge test. | F-03's frames and placards; O-02's restraint and index | Dark ground; high-contrast Bodoni; outline frames with no shadow |

Share cards are written with inline styles only (flex, solid fills, borders, text, simple shapes; no grid, blur, filters, blend modes or masks) so the share-image renderer could draw them. Their `fontFamily` values point at the lab's CSS font variables; the renderer would name the loaded font files instead.
