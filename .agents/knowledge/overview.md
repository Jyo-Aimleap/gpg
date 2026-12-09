# Project Overview: Grandpa's Garden

An e-commerce platform for **Grandpa's Garden** (authentic Malabar spices), built with a lean **Medusa v2** backend and an **Astro 5** storefront.

## Tech Stack

- **Backend (`apps/backend`)**: Medusa v2 (`2.23.2`), TypeScript, Express/Medusa HTTP, built-in Medusa Admin (`/app`), `google-auth-library`.
- **Database**: PostgreSQL 17 (local system service `postgresql-x64-17` on `localhost:5432`, database `medusa_gpg`).
- **Cache / Events / Locks**: Redis (`redis:alpine` in Docker container `gpg-redis` on `localhost:6379`).
- **Storefront (`apps/storefront`)**: Astro 5 (`5.7.13`), React 19, Tailwind CSS v4 (`@tailwindcss/vite`), TypeScript.
- **Deployment Target**: Railway (`MEDUSA_WORKER_MODE=shared`, `0.0.0.0:${PORT}`, `REDIS_URL?family=0`).

## Local Development Environment

### 1. Node.js Version
- `apps/backend` requires **Node `>=22.0.0`** (`.nvmrc` is set to `22`).
- Local machine has `v20.19.3` active by default and `v22.16.0` installed under `nvm` (`C:\Users\jyoth\AppData\Local\nvm\v22.16.0`).
- Always ensure Node `22.16.0` is on `PATH` (or `nvm use 22.16.0`) when running backend commands (`build`, `dev`, `start`, `migrate`, `seed`).

### 2. Local PostgreSQL 17 & Docker Redis
- **PostgreSQL**: Windows service `postgresql-x64-17` running on `localhost:5432` with database `medusa_gpg`.
- **Redis**: Docker Desktop container `gpg-redis` (`redis:alpine` mapped to `0.0.0.0:6379`, `--restart unless-stopped`).
  - Verify Redis: `docker exec gpg-redis redis-cli ping` → `PONG`.
- **Backend `.env`**: Located at `apps/backend/.env` (gitignored; template at `apps/backend/.env.template`):
  - `MEDUSA_WORKER_MODE=shared`
  - `DATABASE_URL=postgresql://postgres:***@localhost:5432/medusa_gpg`
  - `REDIS_URL=redis://localhost:6379?family=0`
  - `STORE_CORS=http://localhost:4321`
  - `ADMIN_CORS=http://localhost:9000,http://localhost:5173`
  - `AUTH_CORS=http://localhost:9000,http://localhost:4321,http://localhost:5173`

### 3. Seeded Storefront Integration Keys
- **Publishable API Key** (linked to `Default Sales Channel`):
  `pk_c71387aa92a5be9787d7c14bf5c14860c2a19566e8330ff5d5e7c45c62df6f4d`
- Pass as `x-publishable-api-key` header from `@medusajs/js-sdk` in `apps/storefront`.

## Troubleshooting
- **`TEXT_ENCODINGS.union is not a function` during `medusa build`**: Running under Node 20 instead of Node 22. Switch to Node `22.16.0`.
- **`No service found in module Locking`**: `@medusajs/medusa/locking-redis` must be registered as a provider inside `@medusajs/medusa/locking`'s `options.providers` array, not as a top-level module.
- **Railway Redis connection hangs**: Ensure `?family=0` is appended to `REDIS_URL` for dual-stack IPv4/IPv6 resolution.
