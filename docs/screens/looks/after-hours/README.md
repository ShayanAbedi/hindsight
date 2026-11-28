# After Hours look: screens

Captured at 390x844 in headless Chrome with the look switched on (`pr_look=after-hours`) and `prefers-reduced-motion: reduce`, so every slide shows its final state.

- `landing.png`: the landing page, full length.
- `demo-trader-01..15.png`: `/demo`, every slide of the sample trader; `demo-trader-end.png` is the end screen with the demo share panel.
- `demo-holder-01..09.png`: `/demo#holder`, every slide of the holdings-only sample person.
- `recap-partial.png`, `recap-partial-finale-prompt.png`: `/recap` after the mock sign-in, while history is still syncing (holdings first), and its finale with the "Your trades are in" prompt.
- `recap-full-opener.png`, `recap-full-finale.png`: the full recap once the mock's trades arrive.
- `recap-end-share.png`, `recap-end-friend.png`: the end screen: share panel, send-to-a-friend, rebuild and data notes.
- `share-page.png`: `/s/<id>` for a card made in this look; `share-card-image-story.png` is that stored card's 9:16 image.
- `share-{trader,holder}-{story,square,og}.png`: `/api/share/preview` for both sample people at all three sizes.
- `privacy.png`, `open-in-browser.png`: default pages restyled by the look's tokens.

The landing, demo, privacy, open and preview images come from a production build. The signed-in screens come from the dev server, because the mock sign-in only runs in local development; the small round dev indicator shows in those.

The share images are drawn with stand-in faces (the app's bundled Archivo) until static Bodoni Moda and Instrument Sans files are added under `src/lib/share/looks/after-hours/fonts/`; see `src/lib/share/looks/after-hours/fonts.ts`.
