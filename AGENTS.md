<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## What this is

A story-style recap of a person's 2026 brokerage activity, built on SnapTrade Personal OAuth. [docs/spec.md](docs/spec.md) is the single source of truth for behaviour; use the words in [GLOSSARY.md](GLOSSARY.md); the reasons behind surprising choices are in [docs/adr/](docs/adr/).

## Seams

Areas meet only through `src/lib/contracts/` (types, routes, cookie names, fixtures) and the files marked `SEAM`, each a placeholder with its final signature. Replace the placeholder you own; call the others as they are.

`src/lib/contracts/`, `src/lib/config.ts` and `src/lib/theme.ts` are shared. Change them only by adding an optional field or a new export, and list every such change in your final report.

## Areas

Work inside your area's paths. When you need something from another area, call its seam and note the gap in your final report.

| Area | Owns |
|---|---|
| data | `src/lib/snaptrade/`, `src/lib/session/`, `src/lib/store/`, `src/app/api/auth/`, `src/app/api/recap/`, `src/app/api/session/`, `supabase/`, `neon/` |
| stats | `src/lib/stats/`, `src/lib/moments/`, `src/lib/demo/` |
| look | `src/components/looks/plate/` (every slide, the Trader Card, the chrome, the landing page), `src/lib/share/looks/plate*` (share images) |
| player | `src/components/player/`, `src/components/slides/` (clock, copy helpers), `src/app/recap/`, `src/app/demo/`, `src/app/globals.css` |
| share | `src/lib/share/`, `src/components/share/`, `src/app/s/`, `src/app/api/share/` |
| growth | `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/privacy/`, `src/app/open/`, `src/components/landing/`, `src/components/quiz/`, `src/components/connect/`, `src/lib/analytics/`, `src/lib/roast/` |

## Checks

`pnpm typecheck`, `pnpm test` and `pnpm build` pass before you report done. Tests sit beside the code as `*.test.ts`. Stats and share-image code are written test-first.

## Working rules

- Commit to your own branch in small commits; leave pushing and merging to the owner.
- Secrets come from env vars named in `.env.example`; when one is missing, build against a mock and say so in your report.
- Report plainly what you verified by running it and what you could not.
