import { validateAuthCallbackWorkflow } from "@medusajs/medusa/core-flows"
import { ensureGoogleCustomer } from "../../lib/ensure-google-customer"

/**
 * Automatically creates a Medusa Customer account on first Google OAuth2 login.
 */
validateAuthCallbackWorkflow.hooks.authCallbackValidated(
  async (
    { auth_identity, auth_provider, provider_data, actor_type },
    { container }
  ) => {
    if (actor_type !== "customer" || auth_provider !== "google") {
      return
    }

    const claims = (provider_data?.claims ?? {}) as Record<string, unknown>
    const providerMetadata = (auth_identity.provider_identities?.[0]
      ?.user_metadata ?? {}) as Record<string, unknown>

    const email =
      (claims.email as string | undefined) ||
      (providerMetadata.email as string | undefined)

    if (!email) {
      return
    }

    await ensureGoogleCustomer({
      container,
      authIdentityId: auth_identity.id,
      email,
      firstName:
        (claims.given_name as string | undefined) ||
        (providerMetadata.given_name as string | undefined) ||
        "",
      lastName:
        (claims.family_name as string | undefined) ||
        (providerMetadata.family_name as string | undefined) ||
        "",
    })
  }
)
