# What the UI needs from the API

This is a request to the backend agent. It lists what the UI's pages need, described in terms of the
backend's existing entities (`Store`, `StoreListing`, `PriceSnapshot`, `Product`, `WatchlistItem`,
`ScrapeRun`). Paths and field names are suggestions. The contract in
`../WhiskyTracker/contract/openapi.json` is what counts, and the UI will build on whatever it defines.

General:

- Everything lives under `/api`. UI and API share one origin, so there's no CORS.
- Prices: the shelf price only (`PriceSnapshot.Price`), as a decimal number in EUR. There are no
  discount, sale or "old price" fields.
- Timestamps: ISO 8601 with offset.
- Lists are paginated (e.g. `page`/`pageSize` plus `total`, or a cursor) so the phone doesn't load
  everything at once.
- Errors use one shape across endpoints (ASP.NET `ProblemDetails` is fine).
- Give the operations stable `operationId`s; they become the names in the generated types.

## Public (no sign-in)

### Stores — `GET /api/stores`

Shows each store with its scrape freshness, and fills the store filters.

- `code`, `name`, `baseUrl`
- last successful scrape time (from `ScrapeRun`), so the UI can show "prices as of …" and flag a
  stale store

### Search — `GET /api/products?q=&store=&page=`

Covers the home page and search.

- `q`: free text matched against product name / brand (diacritic-insensitive would be good:
  "Laphroaig" and Lithuanian store names)
- optional `store` filter (store code), optional `inStock=true`
- per result: product `id`, `name`, `brand`, `ageYears`, `volumeMl`, `abv`, an image URL (any
  listing's `ImageUrl`), the **lowest current shelf price** and which store has it, how many stores
  list it, and whether any of them has it in stock
- Every listing belongs to a product (since backend#9, single-store bottles included), so the
  product id is the only id the UI links to.

### Product — `GET /api/products/{id}`

The product page.

- product attributes as above, plus `ean`
- product ids are stable, but when two products merge the absorbed id goes away: that returns
  `404` ProblemDetails, which the UI shows as "not found"
- every listing of it: listing `id`, store (`code`, `name`), `url` (link out to the store),
  `rawName`, current shelf price, `inStock`, `lastSeenAt`, `isActive`, and when the price last
  changed

### Price history — `GET /api/products/{id}/history?from=&to=`

The price chart on the product page. It shows one line per store.

- for each listing: the store, plus the list of `PriceSnapshot`s (`scrapedAt`, `price`, `inStock`)
- snapshots are written only on change, so the UI draws step lines. It also needs each listing's
  `lastSeenAt` to extend the last step to "now", and `isActive` to end a line where the listing
  disappeared.
- default range: everything (the data is small). `from`/`to` are optional.

### Recent changes — `GET /api/changes?since=&store=&page=`

This is the main feature: quiet shelf-price changes across stores.

- one entry per new `PriceSnapshot` where price or stock changed versus the previous snapshot of
  that listing: `listingId`, `productId`, product/listing name, store, previous price, new price,
  previous and new `inStock`, `scrapedAt`
- also newly seen listings (first snapshot) and listings that went inactive, marked with a kind
  such as `priceChange | stockChange | new | gone`
- newest first. Filters: `since` (timestamp), `store`, and ideally `kind`.

## Signed in

### Auth

- `GET /api/auth/login?returnUrl=`: starts Google sign-in, ends by redirecting back to
  `returnUrl` (same-origin paths only) with the HttpOnly session cookie set
- `POST /api/auth/logout`
- `GET /api/me`: `401` when not signed in, otherwise display name, email, avatar URL. The UI
  uses this to decide between showing "Sign in" and the user menu.

### Ownership and CSRF (applies to everything below)

- The API enforces ownership, not the UI. `PATCH`/`DELETE /api/me/watchlist/{id}` and
  `POST /api/me/notifications/{id}/read` must return `404` for an id that belongs to another user
  (rather than `403`, so they don't reveal that the id exists).
- The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax` (or `Strict`). Mutating calls
  (`POST`/`PATCH`/`DELETE` under `/api/me` and `POST /api/auth/logout`) also need CSRF protection:
  ASP.NET antiforgery, or reject requests that aren't `Content-Type: application/json`. The UI
  always sends JSON. If antiforgery is used, document in the contract how the UI gets the token.

### Watchlist — `/api/me/watchlist`

- `GET`: the user's items. Each has `id`, `targetPrice`, `createdAt`, and the followed product
  **or** listing with the same summary as search results (current lowest price, store, in stock),
  so the list renders without extra calls.
- `POST` `{ productId | listingId, targetPrice? }`: follow. It should be idempotent per user and
  product/listing.
- `PATCH /api/me/watchlist/{id}` `{ targetPrice }`
- `DELETE /api/me/watchlist/{id}`
- The product page needs to know whether the current product is already followed, either via a
  field on `GET /api/products/{id}` when signed in, or via the watchlist list.

(`WatchlistItem` has no user reference yet, so this needs a user entity and ownership.)

### Notifications — `/api/me/notifications`

- `GET ?unreadOnly=&page=`: entries are generated when a followed product/listing changes shelf
  price or stock, or reaches its `targetPrice`. Each has `id`, kind, product/listing, store, old →
  new price, `createdAt`, `readAt`.
- `GET /api/me/notifications/unread-count`, for the badge on the Alerts tab
- `POST /api/me/notifications/{id}/read` and `POST /api/me/notifications/read-all`

Web Push (alerts when the app is closed) can come later. It would need `POST /api/me/push-subscriptions`
and a VAPID public key endpoint.

## Priority

1. Stores, search, product, price history (makes the public app usable)
2. Recent changes
3. Auth + `/api/me`
4. Watchlist
5. Notifications
