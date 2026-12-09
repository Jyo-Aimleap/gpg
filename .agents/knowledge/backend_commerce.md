# Backend Commerce, Configuration & Seeding (`apps/backend`)

## Configuration (`apps/backend/medusa-config.ts`)

- **Worker Mode**: `MEDUSA_WORKER_MODE=shared` (single-instance HTTP + background workers in one process).
- **Binding**: `npm run start` executes `medusa start -H 0.0.0.0` and binds to `process.env.PORT` (default `9000`).
- **Admin Dashboard**: `admin: { disable: false }` builds and serves Medusa Admin at `/app`.
- **Modules**:
  - `@medusajs/medusa/auth`: `auth-emailpass` (always) + `auth-google` (when `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` are set).
  - Conditional `@medusajs/medusa/file` (`@medusajs/medusa/file-s3`, `id: "s3"`, `acl: false`) when `BUCKET_NAME`, `BUCKET_ENDPOINT`, `BUCKET_ACCESS_KEY_ID`, and `BUCKET_SECRET_ACCESS_KEY` are set (e.g., Railway Storage Bucket `gpg-media-staging`), with `file_url` defaulting to `FILE_PUBLIC_URL` or `${BACKEND_PUBLIC_URL}/media`.
  - Conditional Redis modules (when `REDIS_URL` is set):
    - `@medusajs/medusa/cache-redis`
    - `@medusajs/medusa/event-bus-redis`
    - `@medusajs/medusa/locking` with provider `@medusajs/medusa/locking-redis` (`id: "locking-redis"`, `is_default: true`)
- **Omitted Bloat**: No promotion/coupon modules, multi-warehouse routing, gift cards, FX conversion schedulers, or notification/email plugins.

---

## Multi-Market Regions & Pricing

Seeded idempotently in `apps/backend/src/scripts/seed.ts` (`npm run seed`). Each region uses `pp_system_default` as payment provider and has **zero overlapping ISO-2 country codes**:

| Region Name | Currency | ISO-2 Country Codes |
| :--- | :--- | :--- |
| **India** | `inr` | `in` |
| **United States & Rest of World** | `usd` | `us`, `ca`, `sg`, `my`, `jp`, `kr` |
| **Eurozone & Europe** | `eur` | `de`, `fr`, `nl`, `it`, `es`, `ie`, `be`, `at`, `ch`, `no` |
| **United Kingdom** | `gbp` | `gb` |
| **UAE** | `aed` | `ae` |
| **Australia** | `au` | `au` |

Store supported currencies: `inr` (default), `usd`, `eur`, `gbp`, `aed`, `aud`.

---

## Stock Location & Geographic Shipping Zones

- **Stock Location**: `India Warehouse` (Kochi, `IN`), linked to `Default Sales Channel` and `manual_manual` fulfillment provider.
- **Fulfillment Set**: `India Warehouse Shipping` (`type: "shipping"`) with 5 non-overlapping Service Zones and flat-rate `Standard` shipping options (`enabled_in_store: true`, `is_return: false`):

| Service Zone | Countries | Flat-Rate Prices |
| :--- | :--- | :--- |
| **India Domestic** | `in` | `79 INR` |
| **Middle East & Asia** | `ae`, `sg`, `my`, `jp`, `kr` | `45 AED`, `12 USD` |
| **UK & Europe** | `gb`, `de`, `fr`, `nl`, `it`, `es`, `ie`, `be`, `at`, `ch`, `no` | `12 GBP`, `14 EUR` |
| **North America** | `us`, `ca` | `15 USD` |
| **Australia** | `au` | `22 AUD` |

---

## Media Streaming, Bucket Upload & Storefront Rebuild

- **Public Media Route (`apps/backend/src/api/middlewares.ts`)**: `GET /media/*` streams objects from `Modules.FILE` (`getDownloadStream`) with `Cache-Control: public, max-age=31536000, immutable` so private Railway Storage Buckets work cleanly with `<img>`, `og:image`, Google Shopping crawlers, and Cloudflare Edge CDN.
- **Bucket Migration Script (`apps/backend/src/scripts/upload-media-to-bucket.ts`)**: Idempotent `medusa exec ./src/scripts/upload-media-to-bucket.ts` uploads `jars/*.webp` and `spices/*.webp` and attaches `thumbnail`, `images`, and `metadata.accent_image` to each product.
- **Storefront Rebuild Subscriber (`apps/backend/src/subscribers/storefront-rebuild.ts`)**: Listens to `product.*` and `product-category.*` events and triggers a storefront rebuild (15s debounce) via `STOREFRONT_DEPLOY_HOOK_URL` or Railway GraphQL (`RAILWAY_PROJECT_TOKEN` + `RAILWAY_STOREFRONT_SERVICE_ID` + `RAILWAY_ENVIRONMENT_ID`).

---

## Seeded Products (Matching Storefront Catalog)

All 3 storefront products (`55g Jar`, `manage_inventory: true`, `100` units stocked at `India Warehouse`, `Spice Powders` category, tags, and storefront `metadata`) are seeded idempotently with fixed psychological prices:

| Product | Handle | SKU | INR | USD | EUR | GBP | AED | AUD |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Malabar Nutmeg Powder** | `nutmeg-powder` | `GPG-NUTMEG-55G` | 169 | 5.99 | 5.49 | 4.99 | 22 | 8.99 |
| **Malabar Black Pepper Powder** | `black-pepper-powder` | `GPG-PEPPER-55G` | 199 | 6.99 | 6.49 | 5.99 | 26 | 9.99 |
| **Malabar Cardamom Powder** | `cardamom-powder` | `GPG-CARDAMOM-55G` | 199 | 6.99 | 6.49 | 5.99 | 26 | 9.99 |
