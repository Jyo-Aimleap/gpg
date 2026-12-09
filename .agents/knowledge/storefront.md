# Astro Storefront (`apps/storefront`)

## Stack & Structure
- **Framework**: Astro `5.7.13` with `@astrojs/react` (`React 19`), `@astrojs/sitemap`, `@tailwindcss/vite` (`Tailwind CSS v4`), `@medusajs/js-sdk`, and TypeScript `5.8.3`.
- **Dev Server**: `http://localhost:4321` (`npm --prefix apps/storefront run dev`).
- **Environment**: `apps/storefront/.env` (template `.env.example`) sets `PUBLIC_MEDUSA_BACKEND_URL`, `PUBLIC_MEDUSA_PUBLISHABLE_KEY`, and optional `PUBLIC_GOOGLE_CLIENT_ID`.
- **SDK Client**: `apps/storefront/src/lib/medusa.ts` initializes `Medusa` with `auth: { type: 'jwt' }`.

## Storefront Pages Wired to Medusa
- **Single Source of Truth (`src/lib/catalog.ts`)**: `getCatalogProducts()`, `getCatalogCategories()`, and `getCatalogTags()` fetch published products (`inr` region pricing, categories, tags, images, and `metadata`) from `medusa.store.product.list()`, falling back to `PRODUCTS` in `src/data/products.ts` if the backend is unreachable. Cached once per `astro build`; uncached in `astro dev` (`import.meta.env.DEV`).
- **Cart Storage**: `BaseLayout.astro` persists cart items (including `variantId`) in `localStorage` (`gg_cart_v1`).
- **Checkout (`src/pages/checkout.astro`)**:
  - Fetches regions (`medusa.store.region.list()`) and resolves regional product variants (`medusa.store.product.list({ region_id })`) by matching `item.variantId` first, falling back to `id` → `slug` → Medusa `handle` (`variants[0]`) for legacy carts.
  - Contact-first form with HTML5 `autocomplete`, returning-customer & `gg_checkout_saved_v1` auto-prefill, sticky order summary with product thumbnails, ₹500 threshold progress bar + 1-click quick-add, dynamic total on the primary CTA, mobile sticky bottom bar, and pre-filled 1-tap Express WhatsApp order link.
  - **Guest Google Auto-Login**: When unauthenticated (`PUBLIC_GOOGLE_CLIENT_ID` set), triggers Google One Tap (`initGoogleOneTap`) and displays a compact `#checkout-google-bar` (`continue with google`) below the `fast checkout` header; signing in auto-fills empty form fields, transfers any active guest cart (`POST /store/carts/:id/customer`), and `/auth/google/callback` honors `gg_auth_return_to` to return to `/checkout/`.
  - Creates a Medusa cart, loads `India Warehouse` zone shipping options (`medusa.store.fulfillment.listCartOptions`), updates shipping/billing addresses, initiates `pp_system_default` payment session, and completes the order (`medusa.store.cart.complete`), clearing `gg_cart_v1`.
- **Account & Google Login (`src/lib/google-auth.ts`, `src/pages/my-account.astro`, `src/pages/index.astro`, `src/components/Navbar.astro`)**:
  - Shared `src/lib/google-auth.ts` centralizes `initGoogleOneTap` (`POST /store/auth/google/one-tap`), `startGoogleOAuth` (with `gg_auth_return_to`), and `persistGoogleSignIn`. On `/` (`index.astro`), One Tap triggers silently only for returning Google users (`gg_last_sign_in_method === 'google'`).
  - Desktop navbar includes an `account` link next to the cart pill (with a `#gg-nav-account-dot` signed-in indicator synced via `medusa_auth_token` and `gg-auth-changed`), matching the mobile drawer's `/my-account/` link.
  - Noka-inspired centered login, registration (`medusa.auth.register` + `medusa.store.customer.create`), and password reset (`medusa.auth.resetPassword`) views framed by floating spice assets.
  - Supports `emailpass` login, Google OAuth2 redirect (`medusa.auth.login('customer', 'google', ...)`), and silent Google One Tap (`POST /store/auth/google/one-tap` when `PUBLIC_GOOGLE_CLIENT_ID` is set).
  - **Remember Last Login / Quick Sign-In**: Persists `gg_last_sign_in_method` (`'google'` | `'password'`) and `gg_last_sign_in_email` in `localStorage` across sign-outs. When the last method was `'google'` (and `PUBLIC_GOOGLE_CLIENT_ID` is set), displays a 1-click Quick Sign-In card with a `"Last used"` badge and a toggle to password login; when `'password'`, pre-fills the email input.
  - **Login/Registration Convergence**: On failed `emailpass` login, calls `POST /store/auth/check-methods` to detect Google-only accounts and offer a 1-click Google Sign-In prompt; on duplicate-email registration, guides the user to sign in with Google or their existing password.
  - **Account Management**: Signed-in view supports editing Profile Details (`first_name`, `last_name`, normalized `phone` via `medusa.store.customer.update`), Saved Addresses (`listAddress`, `createAddress`, `updateAddress`, `deleteAddress`, default shipping), Sign-In & Password (`GET`/`POST /store/customers/me/password` to set or change password), and Recent Orders (`medusa.store.order.list` with total & item count).

## SEO, Schemas & Adding New Products (CMS-Ready)
- **Centralized SEO Layer**:
  - `src/data/seo.ts`: `SITE_SEO` (brand, merchant shipping/return defaults), `PAGE_SEO` (per-route `title`, `description`, `ogImage`, `noindex`), `getCategorySeo()`, and `getTagSeo()`.
  - `src/data/faqs.ts`: `FAQS` single source of truth shared between `FaqSection.astro` and `FAQPage` JSON-LD.
  - `src/lib/seo.ts`: JSON-LD builders (`buildOrganizationSchema`, `buildWebsiteSchema`, `buildProductSchema`, `buildCollectionSchema`, `buildBreadcrumbSchema`, `buildFaqSchema`, `buildWebPageSchema`).
  - `src/layouts/BaseLayout.astro`: Accepts `seo`, `noindex`, and `schemas` props; outputs `<meta name="robots">`, canonical URL, Open Graph, Twitter Card, and `<script type="application/ld+json">` tags.
- **Sitemaps, Feeds & AI Discovery**:
  - `@astrojs/sitemap` in `astro.config.mjs` generates `sitemap-index.xml` (filtering out `/cart`, `/checkout`, `/my-account`, `/auth`).
  - `public/robots.txt` disallows utility/auth paths and explicitly allows search & AI search bots (`OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Google-Extended`).
  - `src/pages/google-shopping-feed.xml.ts` generates `/google-shopping-feed.xml` (Google Merchant Center RSS 2.0) from `getCatalogProducts()` and `SITE_SEO`.
  - `src/pages/llms.txt.ts` generates `/llms.txt` dynamically from `SITE_SEO`, `getCatalogProducts()`, and `FAQS`.
- **Adding New Products (Automatic vs. Manual Checklist)**:
  - Adding a published product in Medusa Admin (or `seed.ts`) **automatically** generates its `/product/<slug>/` page, `/product-category/<slug>/`, and `/product-tag/<slug>/` routes on rebuild, along with `Product` (`sku`, `weight` in `GRM`, `countryOfOrigin`, `OfferShippingDetails`, `MerchantReturnPolicy`), `BreadcrumbList`, and `FAQPage` schemas, Open Graph (`og:type="product"`), `sitemap-index.xml`, `/google-shopping-feed.xml`, `/llms.txt`, and `/shop/` `ItemList` schema.
  - **Weight parsing**: Keep `weight` formatted with grams (e.g., `'55g Jar'`) so `weight` (`GRM`) in `Product` schema and `g:shipping_weight` in the Shopping feed parse automatically.
  - **New categories & tags**: `getCatalogCategories()` and `getCatalogTags()` derive routes dynamically from Medusa products; optionally add custom SEO overrides in `CATEGORY_SEO_OVERRIDES` (`src/data/seo.ts`) or `TAG_LABELS` (`src/data/products.ts`).
  - **New static pages**: Add a `PAGE_SEO` entry in `src/data/seo.ts`; for private/utility pages, set `noindex: true` and add the path prefix to `NOINDEX_PREFIXES` in `astro.config.mjs` and `public/robots.txt`.
  - **Barcodes / GTINs**: If products get GTIN/EAN barcodes later, add `gtin` to `Product`, `buildProductSchema()` in `src/lib/seo.ts`, and `g:gtin` (and set `g:identifier_exists` to `true`) in `src/pages/google-shopping-feed.xml.ts`.
