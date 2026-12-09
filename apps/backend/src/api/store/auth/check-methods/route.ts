import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"

/**
 * Checks which sign-in methods (Google / Email+Password) are linked to an email.
 * Used when email/password login fails so Google-only users are prompted to sign in with Google.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.body || {}) as { email?: string }
  const normalizedEmail = (body.email ?? "").trim().toLowerCase()

  if (!normalizedEmail) {
    return res.status(400).json({ message: "Email is required." })
  }

  const customerService = req.scope.resolve(Modules.CUSTOMER)
  const customers = await customerService.listCustomers({
    email: normalizedEmail,
    has_account: true,
  })

  if (!customers.length) {
    return res.status(200).json({ has_google: false, has_password: false })
  }

  const customerId = customers[0].id
  const authService = req.scope.resolve(Modules.AUTH)
  const identities = await authService.listAuthIdentities(
    { provider_identities: { entity_id: normalizedEmail } },
    { relations: ["provider_identities"] }
  )

  const providers = new Set<string>()
  for (const identity of identities) {
    if (identity.app_metadata?.customer_id !== customerId) continue
    for (const pi of identity.provider_identities ?? []) {
      if (pi.provider) providers.add(pi.provider)
    }
  }

  return res.status(200).json({
    has_google: providers.has("google"),
    has_password: providers.has("emailpass"),
  })
}
