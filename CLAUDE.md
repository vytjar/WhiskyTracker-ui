# WhiskyTracker UI

Role: you are the **UI agent**. This repo is the installable PWA for WhiskyTracker, mainly used on an
Android phone. The backend (C# API) lives in `../WhiskyTracker`, worked on by a backend agent.
A reviewer session checks PRs in both repos.

## Stack
- Vite + React + TypeScript, `vite-plugin-pwa` (installable, offline shell), TanStack Query for data.
- A lightweight chart library for price history.
- Mobile-first layout; it must work well on a phone screen and in desktop browsers.

## API
- `../WhiskyTracker/contract/openapi.json` is the API contract. `npm run api:sync` copies it into this
  repo and regenerates TypeScript types with `openapi-typescript`; commit both.
- Call the API only through the generated types. Never hand-write request/response shapes.
- Run `api:sync` before building on top of a backend change. If you need an endpoint or field the
  contract doesn't have, don't invent it: describe what you need so the backend agent can add it.
- In development the Vite dev server proxies `/api` to the local API, so UI and API share one origin.
  Auth is an HttpOnly session cookie set by the API (Google sign-in); don't store tokens in
  localStorage and don't rely on CORS.
- Public pages (search, product, price history, recent changes) need no sign-in; watchlist and
  notifications do.

## Domain
- Lithuanian law bans alcohol discounts: show the shelf price only. No "sale" or "discount" UI.
- The point of the app is spotting quiet shelf-price changes across stores.

## Branches and PRs
- `dev` is the integration branch; branch features off `dev` and open PRs into `dev`.
- If a PR depends on an unmerged backend PR, link it in the PR body.

## Talking to the other agents
Sessions on this machine message each other with SendMessage (find them with ListAgents). The user may
rename them to whisky-backend / whisky-ui / whisky-reviewer; until then use ListAgents to find them.
- PR opened or updated → message the reviewer. First line `review-request: ui#<n> <title>`, then one
  line each: what changed, which contract version it was synced against, which backend PR it depends
  on (if any).
- `contract-changed: backend#<n>` from the backend means an API change merged → run `api:sync`.
- `review-done: ui#<n> — <k> blocking, <m> minor` from the reviewer → fix, push, reply on each GitHub
  comment, then message the reviewer `fixes-pushed: ui#<n>`.
- Need an endpoint or field the contract lacks → message the backend with what the screen needs;
  don't invent it.
- GitHub PR comments stay the record; messages only announce that something is ready.
