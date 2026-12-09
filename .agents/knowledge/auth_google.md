# Google Automatic Customer Authentication

## Security Invariant
- `authMethodsPerActor` in `apps/backend/medusa-config.ts` restricts `"google"` to **`customer` only**:
  - `customer`: `["emailpass", "google"]` (when `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` are set)
  - `user` (Admin): `["emailpass"]` **only** — never map `"google"` to `"user"` without an explicit domain/allowlist check.

---

## Shared Customer Provisioning Helper
- **File**: `apps/backend/src/lib/ensure-google-customer.ts`
- **Behavior**: Looks up an existing customer by `email` via `Modules.CUSTOMER`. If none exists, runs `createCustomerAccountWorkflow` with `has_account: true`, `first_name`, `last_name`, and links `authIdentityId`.

---

## Flow 1: Google OAuth2 Redirect (`@medusajs/medusa/auth-google`)
- **Config**: Registered under `@medusajs/medusa/auth` in `medusa-config.ts` when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. Uses `GOOGLE_CALLBACK_URL` (default `http://localhost:4321/auth/google/callback`).
- **Auto-Customer Hook**: `apps/backend/src/workflows/hooks/google-auth-customer.ts`
  - Hooks into `validateAuthCallbackWorkflow.hooks.authCallbackValidated`.
  - Runs only when `actor_type === "customer"` and `auth_provider === "google"`.
  - Reads `provider_data.claims` (`email`, `given_name`, `family_name`) with fallback to `auth_identity.provider_identities[0].user_metadata`, and calls `ensureGoogleCustomer`.

---

## Flow 2: Google One Tap Automatic Sign-In
- **Endpoint**: `POST /store/auth/google/one-tap` (`apps/backend/src/api/store/auth/google/one-tap/route.ts`)
- **Request Body**: `{ "credential": "<Google GIS ID Token>" }`
- **Behavior**:
  1. Returns `501` if `GOOGLE_CLIENT_ID` is not configured.
  2. Verifies the Google ID token via `OAuth2Client.verifyIdToken` (`google-auth-library`) against `GOOGLE_CLIENT_ID`, requiring `email` and `email_verified === true`.
  3. Finds or creates an `AuthIdentity` (`provider: "google"`, `entity_id: email`) via `Modules.AUTH`.
  4. Calls `ensureGoogleCustomer` to find/create the linked Medusa `Customer`.
  5. Issues a standard Medusa customer JWT (`actor_type: "customer"`, `actor_id: customer.id`, `auth_identity_id`) signed with `configModule.projectConfig.http.jwtSecret`.
- **Response**: `{ "token": "<medusa-customer-jwt>" }` (`200 OK`).
