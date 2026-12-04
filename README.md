Vitrine headless de démonstration pour cyclo.atelier, atelier fictif de vélos reconditionnés à Grenoble.

# cyclo.atelier

Portfolio project for a final-year web engineering student. The client is fictional: a Grenoble workshop that has sold refurbished bikes on WooCommerce for six years, with 34 plugins and a heavy theme. The shop is slow on mobile, afraid of breaking production on every update, and cannot filter bikes by size or use.

This repository is the replacement storefront. WooCommerce stays the back office. The Next.js app is pre-rendered, searched and filtered in French, and kept fresh by signed webhooks. No Docker and no paid API key are required to browse, filter, find a frame size, fill the cart, and place a test order.

## Screenshots

Desktop home, catalogue, product and the architecture page. The mobile frame is the home page.

![Home](docs/screenshots/desktop-accueil.png)

![Catalogue](docs/screenshots/desktop-catalogue.png)

![Product](docs/screenshots/desktop-produit.png)

![Architecture](docs/screenshots/desktop-architecture.png)

![Mobile home](docs/screenshots/mobile-accueil.png)

## Architecture

```mermaid
flowchart LR
  visitor[Visitor]
  cdn[Vercel CDN]
  next[Next.js storefront]
  woo[WooCommerce]
  meili[Meilisearch]
  stripe[Stripe Checkout]

  visitor --> cdn --> next
  woo -->|"REST catalogue, orders"| next
  woo -->|"signed webhooks"| next
  next -->|"on-demand revalidation"| cdn
  next --> meili
  next --> stripe
  stripe -->|"checkout.session.completed"| next
  next -->|"create or update order"| woo
```

| Piece | Role in this repo |
| --- | --- |
| `CatalogRepository` | Typed catalogue and orders. `WooCommerceCatalogRepository` talks to the REST API. `MockCatalogRepository` serves the seed and is what `npm run dev` uses. |
| Search | `SearchQuery` is shared. Meilisearch is used when `MEILISEARCH_HOST` and `MEILISEARCH_API_KEY` are set. Otherwise filtering runs in memory on the cached catalogue. |
| Webhooks | `POST /api/webhooks/woocommerce` checks the WooCommerce HMAC (`X-WC-Webhook-Signature`) before it changes stock and calls `revalidateTag`. `POST /api/webhooks/stripe` checks Stripe's signature, then marks the order paid or releases a reservation. |
| Checkout | The cart is an HttpOnly signed cookie. Prices are read on the server. With `STRIPE_SECRET_KEY`, the shopper is sent to Stripe Checkout (test mode) and the order is created in WooCommerce as pending. Without a key, the order is recorded as paid in the demo adapter. |

## Caching and revalidation

Cache Components are on (`cacheComponents` and `partialPrefetching` in `next.config.ts`).

- `loadCatalog` and `loadProduct` use `use cache`, `cacheLife("hours")` and the tag `products` (plus `product:<slug>`).
- Home, product, atelier and sitemap are prerendered from that cache. Known product URLs are generated with `generateStaticParams`.
- Catalogue filters, the cart and checkout read request data (`searchParams`, cookies) inside `<Suspense>`, so the shell stays static and the dynamic part streams.
- A valid WooCommerce webhook calls `revalidateTag(tag, { expire: 0 })` and `revalidatePath` for `/`, `/catalogue` and the product. The next request rebuilds the cache from the repository.
- In demo mode the repository lives on `globalThis`, because the App Router can evaluate the same module twice. A real WooCommerce shop does not need that: stock lives in WooCommerce and the cache just refetches it.
- Checkout reads the repository directly, not the page cache, so a sale cannot be priced from a stale snapshot.

Lab data is not field INP. The budget uses Lighthouse's total blocking time as the lab stand-in for INP, which matches the "under 200 ms" goal on the architecture page.

## Performance budget

Lighthouse CI runs in GitHub Actions on a mobile simulation (four URLs, one run). Local result against `next start`, 4 December 2026:

| URL | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT | JS transfer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 100 | 100 | 100 | 100 | 0.92 s | 0 | 57 ms | 146 KB |
| `/catalogue` | 100 | 100 | 100 | 100 | 0.91 s | 0 | 59 ms | 146 KB |
| `/produit/velo-de-ville-7-vitesses` | 100 | 100 | 100 | 100 | 0.91 s | 0 | 59 ms | 152 KB |
| `/architecture` | 100 | 100 | 100 | 100 | 0.91 s | 0 | 56 ms | 146 KB |

Budgets enforced in `lighthouserc.cjs`: LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 200 ms, script transfer ≤ 170 KB, and category scores of at least 0.90 (performance, best practices) or 0.95 (accessibility, SEO). HTTPS audits are off because CI collects over `http://127.0.0.1`.

How the pages stay inside that budget:

- Server Components by default. The cart count is a server read of the cookie, not a client store.
- Forms are native GET/POST. Filters, the size finder, cart updates and checkout work without a client bundle of their own.
- Listing illustrations are inline SVG with a reserved aspect ratio. Product pages also expose the drawing through `next/image` (`/illustrations/[slug]`). On small screens the title comes first, so the title stays the LCP element.
- `next/font` self-hosts Bricolage Grotesque and Inter. JetBrains Mono is loaded only on `/architecture`.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The seed is about thirty refurbished bikes. The home finder opens the catalogue on city bikes, size M, electric. A height in centimetres on `/catalogue` recommends a frame and lists every bike whose range contains that height.

Demo checkout does not call Stripe. Confirm an order and the success page shows a `CA-…` number stored in the mock WooCommerce adapter.

Copy `.env.example` to `.env.local` only when you want a real back office:

| Variable | Effect |
| --- | --- |
| `WOOCOMMERCE_URL`, `WOOCOMMERCE_CONSUMER_KEY`, `WOOCOMMERCE_CONSUMER_SECRET` | Switch the repository from the seed to the REST API. |
| `WOOCOMMERCE_WEBHOOK_SECRET` | HMAC key. The public demo default is `demo-webhook-secret` when this is empty. Replace it outside the demo. |
| `MEILISEARCH_HOST`, `MEILISEARCH_API_KEY`, `MEILISEARCH_INDEX` | Optional search index. The adapter creates the index, settings and documents, then falls back to memory if the host errors. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Test-mode Checkout. The webhook URL is `/api/webhooks/stripe`. |
| `CART_SECRET` | Signs the cart cookie. Demo default: `demo-cart-secret`. |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs, sitemap, Stripe return URLs. |

WooCommerce products are mapped from attributes `pa_usage`, `pa_taille`, `pa_assistance`, `pa_etat` and from meta such as `frame_material`, `drivetrain`, `revised_at`. The 80-point checklist is derived from the product id so the demo does not need eighty meta rows. See `lib/catalog/woocommerce-mapper.ts`.

## Tests

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run lhci
```

Unit tests cover frame advice, the seed, signed cart cookies, checkout validation, WooCommerce HMAC, the REST mapper, Meilisearch filters, trade-in estimates and order reservation. Playwright drives the demo: filter, size finder, cart, test checkout, architecture page, and a signed webhook that puts a sold bike back in stock.

Node.js 22 or newer. `npm run lhci` needs Chrome. In GitHub Actions the workflow points `CHROME_PATH` at the Chromium installed for Playwright.

## Deploy on Vercel

The app is a standard Next.js project. Import the repository, set the environment variables above for Production, and deploy. Then point WooCommerce webhooks at `https://<domain>/api/webhooks/woocommerce` (topics `product.updated`, `product.created`, `product.deleted`) and Stripe at `https://<domain>/api/webhooks/stripe` (`checkout.session.completed`, `checkout.session.expired`).

`NEXT_PUBLIC_SITE_URL` should be the public origin so canonical links and Stripe return URLs match the domain. Set a private webhook secret and cart secret. Do not keep the demo defaults.

## Trade-offs

- **Demo adapter versus WooCommerce.** The mock is one process of memory. It is enough to develop and to show webhooks. It is not a multi-instance stock service. Production stock stays in WooCommerce.
- **Checklist generated, not stored.** The eighty points are deterministic from the product id and whether the bike is electric. A real workshop would keep the sheet in product meta.
- **Cart cookie, not a Woo session.** The storefront owns the cart so the theme and its scripts never load. The cookie is signed, but order ids in the demo are sequential. The success link also carries an unguessable token.
- **Stripe reserves stock at order creation.** A pending order decrements stock. `checkout.session.expired` puts it back. If that webhook never arrives, the bike stays reserved.
- **Meilisearch tasks are asynchronous.** The first search after a cold index can fail while settings propagate. The storefront catches that and filters in memory.
- **One language.** The UI is French. There is no locale switch.
- **No customer accounts.** Accounts remain in WooCommerce. This demo does not invent a login.
- **Lab Web Vitals.** The table above is Lighthouse on a throttled mobile profile, not CrUX field data. The architecture page says the same thing.

## Layout

```
app/                  routes, webhook handlers, sitemap
components/           server UI
lib/catalog           types, seed, both repositories, cache tags
lib/search            filters, URL parsing, Meilisearch
lib/cart              signed cookie
lib/checkout          Zod form and quote
lib/webhooks          WooCommerce signature and stock update
tests/unit            Vitest
tests/e2e             Playwright
lighthouserc.cjs      performance budget
```
