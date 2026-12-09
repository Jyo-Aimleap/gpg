# Agent Knowledge Base: Grandpa's Garden

Welcome to the **Grandpa's Garden** (`GPG`) codebase. This document serves as the persistent architectural compass and operational guideline for AI agents.

---

## 1. System Architecture

Monorepo organized under `Grandpas/apps/`:
- **`apps/backend`**: Medusa v2 (`2.23.2`) with TypeScript, PostgreSQL 17, Redis, built-in Admin at `/app`, and Node.js `>=22.0.0` (`.nvmrc`: `22`).
- **`apps/storefront`**: Astro 5 (`5.7.13`) with React 19, Tailwind CSS v4, and TypeScript.
- **Deployment Target**: Railway single-instance (`MEDUSA_WORKER_MODE=shared`, binding `0.0.0.0:${PORT}`, pre-deploy `npx medusa db:migrate`, Redis `?family=0` for private IPv4/IPv6).

### Core Commands
- **Backend Build / Dev / Start**: `npm --prefix apps/backend run build` / `dev` / `start`
- **Backend Migrate / Seed**: `npm --prefix apps/backend run migrate` / `seed`
- **Storefront Build / Dev / Check**: `npm --prefix apps/storefront run build` / `dev` / `check`

---

## 2. Architectural Guardrails (Lean Scope)

- **Keep Medusa Lean**: Only use core commerce (multi-region/currency fixed pricing, `manage_inventory` + reservation on order completion, cart/order lifecycle, `fulfillment-manual` zone shipping). **Do not** add promotion/coupon engines, multi-warehouse routing, gift cards, FX conversion cron jobs, or notification/email plugins unless explicitly requested.
- **Strict Actor Separation in Auth**: Google OAuth2 and Google One Tap are enabled **only for `customer`**. Admin `user` accounts remain `emailpass`-only so arbitrary Google accounts cannot gain Admin access.
- **No Duplicate Region Countries**: Each ISO-2 country code belongs to exactly one Region and one Service Zone.

---

## 3. Module Knowledge Index

Before implementing, refactoring, or modifying features in a domain, **always read its dedicated knowledge document**:

| Functional Area | Path & File Link | Focus & Invariants |
| :--- | :--- | :--- |
| **Overview & Local Setup** | [.agents/knowledge/overview.md](file:///d:/GPG/Grandpas/.agents/knowledge/overview.md) | Stack, local Postgres 17 + Docker Redis (`gpg-redis`), Node 22, Publishable Key, troubleshooting |
| **Backend Commerce & Seed** | [.agents/knowledge/backend_commerce.md](file:///d:/GPG/Grandpas/.agents/knowledge/backend_commerce.md) | `medusa-config.ts`, Redis modules, 6 regions (20 countries), `India Warehouse` zones, idempotent `seed.ts` |
| **Google Customer Auth** | [.agents/knowledge/auth_google.md](file:///d:/GPG/Grandpas/.agents/knowledge/auth_google.md) | `@medusajs/medusa/auth-google`, `authCallbackValidated` hook, `POST /store/auth/google/one-tap` |
| **Astro Storefront** | [.agents/knowledge/storefront.md](file:///d:/GPG/Grandpas/.agents/knowledge/storefront.md) | Astro 5 + React 19 + Tailwind v4 structure, `products.ts`, `@medusajs/js-sdk` integration notes |

---

## 4. Automated Documentation Sync Protocol (Mandatory Post-Feature Step)

After completing any major change, feature, or commit, execute this token-lean checklist:

1. **Check Touched Paths (Name-Only)**:
   Run `git diff --name-only HEAD~1` (or `git status -s`) to list changed files.
2. **Deterministic Module Mapping**:
   - `apps/backend/medusa-config.ts`, `apps/backend/src/scripts/**` → Update `.agents/knowledge/backend_commerce.md`
   - `apps/backend/src/api/store/auth/**`, `apps/backend/src/workflows/hooks/**`, `apps/backend/src/lib/**` → Update `.agents/knowledge/auth_google.md`
   - `apps/storefront/**` → Update `.agents/knowledge/storefront.md`
   - Environment, ports, or local services → Update `.agents/knowledge/overview.md`
3. **New Module Fallback**:
   If touched files belong to an unmapped domain, create `.agents/knowledge/<new_module>.md` and add it to the index table above.
4. **AGENTS.md Size Guard**:
   Keep `AGENTS.md` strictly under 120 lines. Place domain-specific minutiae in `.agents/knowledge/`.

---

## 5. Database & Coding Best Practices

- **Idempotency**: Seed scripts (`src/scripts/seed.ts`) and custom setup scripts must check existing records before creating so repeated runs never fail or duplicate data.
- **Node Version**: Backend (`@medusajs/medusa@2.23.2`) requires Node `>=22.0.0` (`v22.16.0` locally via nvm).
- **Minimal Diffs**: Reuse Medusa core workflows (`@medusajs/medusa/core-flows`) and shared helpers (`src/lib/`) rather than duplicating logic.
- **Ponytail Skill**: Apply the `ponytail` skill ([.agents/skills/ponytail/SKILL.md](file:///d:/GPG/Grandpas/.agents/skills/ponytail/SKILL.md)) for all code additions, planning, and refactoring. Prioritize YAGNI, reuse of existing models/helpers, stdlib/native features over dependencies, and the shortest working diff.
