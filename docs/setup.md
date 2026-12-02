# Setup: keys, database and hosting

How to take Hindsight from "runs on sample data on my machine" to "a public site real people can connect to". Do the parts in order: part 1 needs no hosting and is where bugs against real data will show up.

Every setting is an environment variable named in [`.env.example`](../.env.example). On your machine they go in `.env.local`, which git ignores. On the host they go in the host's settings. Never put a secret in a variable whose name starts with `NEXT_PUBLIC_`: those are sent to the browser.

## Part 1: test with your own brokerage account, on your machine

1. **Make the settings file**, if you do not have one. Every line must be `NAME=value`; a bare value on its own line is ignored.

   ```bash
   cp .env.example .env.local
   ```

2. **Set the session key.** The session cookie is encrypted with it. Any random string of 32 or more characters works. Paste the output as `SESSION_SECRET`.

   ```bash
   openssl rand -base64 32
   ```

3. **Create the OAuth app in the SnapTrade dashboard.** The app expects:

   | Setting | Value |
   |---|---|
   | Flow | Authorization code with PKCE (S256) |
   | Client type | Confidential: it has a client secret and sends it as HTTP Basic auth on the token exchange |
   | Scope | `read` |
   | Redirect URI | `http://localhost:3000/api/auth/callback` |

   The redirect URI must match exactly, including the port. If the dashboard refuses a `localhost` redirect, skip to part 3 and do this test on the hosted address.

4. **Fill in `.env.local`.**

   | Variable | Value |
   |---|---|
   | `APP_URL` | `http://localhost:3000` (the redirect URI is built from this) |
   | `SNAPTRADE_CLIENT_ID` | from the OAuth app |
   | `SNAPTRADE_CLIENT_SECRET` | from the OAuth app |
   | `SNAPTRADE_ISSUER` | leave as `https://api.snaptrade.com` unless the dashboard gives another |

   Leave `SNAPTRADE_MOCK` empty. With a client ID and secret present, the built-in sample sign-in turns itself off.

5. **Restart the dev server** so it reads the new settings, then open `http://localhost:3000` and press the connect button.

   You know the real flow is on when the button takes you to SnapTrade's sign-in page. If the recap starts building straight away with no sign-in, the app is still on sample data: check the two SnapTrade variables and restart.

6. **What to check on the first real run.** Everything so far was built against sample data, so look hard at:

   - The trade count, the busiest month and the top ticker: do they match what you remember?
   - An account whose history SnapTrade will not return (it answers 403): the recap should say it skipped that account, not fail.
   - The Trader Card scores and archetype: plausible for how you trade?
   - The share panel: every design draws, and no dollar amount appears on any of them.
   - **Delete my data** on the recap page: you land on the home page with a confirmation, and `/recap` asks you to connect again. This revokes Hindsight's access at SnapTrade; it does not remove your brokerage connection from your SnapTrade account.

   Without a database (part 2) the recap lives in the server's memory, so restarting the dev server loses it. That is fine for this test.

## Part 2: the database (Neon)

The database holds three things: recap summaries (kept 7 days), share cards, and the anonymous score rows used for ranking. No tokens, names or transactions.

1. **Create a Neon project.** Any region; the free plan is enough to start.
2. **Create the tables.** Open the project's SQL editor, paste the whole of [`neon/schema.sql`](../neon/schema.sql) and run it. It is safe to run again.
3. **Copy the connection string** from the project's Connect panel and set it as `DATABASE_URL`. It starts with `postgres://` or `postgresql://` and holds the database password, so treat it like one. Server only.
4. **Check it.** With `DATABASE_URL` in `.env.local`, restart the dev server, build a recap, and look for a row in `recap_summaries`.

Nothing needs scheduling. The app clears expired summaries each time it writes one. At the end of the season, run `select public.delete_season_recap_ranks();` in the SQL editor to clear the rank rows; it does nothing before 31 January 2027.

Supabase still works instead: run the two files in `supabase/migrations/` in order and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. If both databases are configured, Supabase is used.

## Part 3: hosting

The handoff's default is Vercel; any host that runs a Next.js server works. The app needs a Node server: it is not a static export.

1. **Put the code on GitHub.** The repo has no remote yet and the current work is uncommitted, so this starts with your commit and push.
2. **Import the repo into the host.** The build command is `pnpm build`; the package manager is pinned to pnpm 10 in `package.json`.
3. **Set the environment variables** on the host, for the production environment. See the table in part 5. Three things behave differently in production:

   - `SESSION_SECRET` is required. The app throws without it.
   - The sample sign-in is off. Without the SnapTrade client ID and secret, connecting fails.
   - Without a database, recaps are kept in memory. On a serverless host each instance has its own memory, so recaps and share links will go missing. Treat `DATABASE_URL` as required.

   Use a new `SESSION_SECRET` for production, not the one from your machine.
4. **Deploy, then set the address.** Once you know the public address:

   - set `APP_URL` to it, with `https://` and no trailing slash,
   - add `<that address>/api/auth/callback` as a redirect URI on the SnapTrade OAuth app,
   - redeploy. Variables are read at build time for some pages, so redeploy after changing any of them.
5. **A domain (optional).** None is bought yet. If you add one, point it at the host, then repeat step 4 with the new address: `APP_URL`, the redirect URI, redeploy. Share images print the address from `APP_URL`, so settle this before you start posting cards.

## Part 4: check the hosted site

Do this on a phone as well as a laptop.

- The landing page loads, and the connect button is visible without scrolling.
- Connect goes to SnapTrade, comes back, and the recap plays with music after the first tap.
- Make a share link and open it in a private window: the card shows, with no dollar amounts.
- Paste the share link into a chat app: the preview image appears.
- Open a challenge link from the end of your recap in a private window: the "Can you beat" page shows your card.
- **Delete my data** works, and the share link stops working afterwards.
- Open the site from a link inside Instagram or X. Those in-app browsers are where most visitors will arrive, and the app sends them to a page asking them to open it in their real browser before connecting.

## Part 5: every variable

| Variable | Needed | What it is |
|---|---|---|
| `APP_URL` | Yes | The public address, no trailing slash. OAuth redirect and share links are built from it. |
| `SESSION_SECRET` | Yes | 32+ random characters. Encrypts the session cookie. |
| `SNAPTRADE_CLIENT_ID` | Yes | From the SnapTrade OAuth app. |
| `SNAPTRADE_CLIENT_SECRET` | Yes | From the SnapTrade OAuth app. Secret. |
| `DATABASE_URL` | Yes when hosted | The Neon connection string. Secret. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Only if you use Supabase instead | The project URL and the service role key. The key is secret. |
| `ANTHROPIC_API_KEY` | Optional | Writes the one-line roast at the end. Without it, each archetype's fixed line is used. Secret. |
| `NEXT_PUBLIC_POSTHOG_KEY` | Optional | Counts visits and steps. Without it, nothing is counted. |
| `NEXT_PUBLIC_POSTHOG_HOST` | Optional | Defaults to `https://us.i.posthog.com`. |
| `CONTACT_EMAIL` | Recommended | Shown on the privacy page. Without it, the page points to the author's site. |
| `NEXT_PUBLIC_AUTHOR_NAME`, `NEXT_PUBLIC_AUTHOR_URL` | Optional | Who runs the app, on the privacy page. Defaults are in `src/lib/config.ts`. |
| `NEXT_PUBLIC_APP_NAME` | Optional | Defaults to Hindsight. |
| `SNAPTRADE_ISSUER` | Optional | Defaults to `https://api.snaptrade.com`. |
| `SNAPTRADE_API_BASE` | Optional | Defaults to the issuer. |
| `SNAPTRADE_MOCK` | Leave empty | `1` forces sample data on, `0` forces it off. |
| `NEXT_PUBLIC_SNAPTRADE_LINK_URL` | Optional | Where the "Powered by SnapTrade" badge links. Confirm the exact URL the directory listing needs. |
| `NEXT_PUBLIC_SNAPTRADE_DASHBOARD_URL` | Optional | Where a person manages their brokerage connections. |

## Part 6: things only the owner can do

From the handoff, none of these can be done from the code:

- Confirm eligibility with the organiser.
- Get production API access for the OAuth app. Paper and sandbox accounts do not count.
- Register the client ID for the leaderboard.
- Submit the App Directory listing.
- Marketing.
