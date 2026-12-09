# Google Automatic Customer Authentication

## Security Invariant
- `authMethodsPerActor` in `apps/backend/medusa-config.ts` restricts `"google"` to **`customer` only**:
  - `customer`: `["emailpass", "google"]` (when `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` are set)
  - `user` (Admin): `["emailpass"]` **only** — never map `"google"` to `"user"` without an explicit domain/allowlist check.

---

## Shared Customer Provisioning Helper
- **File**: `apps/backend/src/lib/ensure-google-customer.ts`
- **Behavior**: Normalizes `email` (`trim().toLowerCase()`) and looks up an existing customer by `email` via `Modules.CUSTOMER`. If none exists, runs `createCustomerAccountWorkflow` with `has_account: true`, `first_name`, `last_name`, and links `authIdentityId`.

---

## Account Convergence & Phone Uniqueness
- **Email/Password → Google**: `ensureGoogleCustomer` links the Google `AuthIdentity` to the existing `Customer` (`has_account: true`).
- **Google → Email/Password**:
  - `POST /store/auth/check-methods` (`apps/backend/src/api/store/auth/check-methods/route.ts`): Accepts `{ email }`, returns `{ has_google, has_password }` for `has_account: true` customers so failed email/password logins on Google-only accounts prompt the user to sign in with Google and set a password.
  - `GET` & `POST /store/customers/me/password` (`apps/backend/src/api/store/customers/me/password/route.ts`): Authenticated customer route that lists linked providers (`has_password`, `providers`) and lets a signed-in Google user attach an `emailpass` identity (or change an existing password after verifying `current_password`).
- **OTP-Ready Mobile Number Uniqueness**:
  - `apps/backend/src/lib/normalize-phone.ts`: Normalizes phone numbers to E.164 (defaulting 10-digit Indian numbers to `+91`).
  - `apps/backend/src/workflows/hooks/customer-phone-unique.ts`: Hooks into `updateCustomersWorkflow.hooks.customersUpdated` to normalize `phone` and enforce uniqueness across `has_account: true` customers.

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
