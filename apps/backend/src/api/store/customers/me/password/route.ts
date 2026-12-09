import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type {
  AuthenticationInput,
  IAuthModuleService,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"

async function getCustomerProviders(
  authService: IAuthModuleService,
  customerId: string,
  normalizedEmail: string
) {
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
  return { providers: Array.from(providers), identities }
}

/**
 * Returns connected sign-in providers for the authenticated customer.
 */
export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const customerId = req.auth_context?.actor_id
  if (!customerId) {
    return res.status(401).json({ message: "Unauthorized." })
  }

  const customerService = req.scope.resolve(Modules.CUSTOMER)
  const customer = await customerService.retrieveCustomer(customerId)
  const normalizedEmail = (customer.email ?? "").trim().toLowerCase()

  const authService = req.scope.resolve(Modules.AUTH)
  const { providers } = await getCustomerProviders(
    authService,
    customerId,
    normalizedEmail
  )

  return res.status(200).json({
    has_password: providers.includes("emailpass"),
    providers,
  })
}

/**
 * Sets an email/password credential on a Google-only customer account,
 * or updates the password when emailpass is already linked.
 */
export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const customerId = req.auth_context?.actor_id
  if (!customerId) {
    return res.status(401).json({ message: "Unauthorized." })
  }

  const body = (req.body || {}) as {
    new_password?: string
    current_password?: string
  }
  const newPassword = body.new_password ?? ""
  if (typeof newPassword !== "string" || newPassword.length < 6) {
    return res.status(400).json({
      message: "Password must be at least 6 characters.",
    })
  }

  const customerService = req.scope.resolve(Modules.CUSTOMER)
  const customer = await customerService.retrieveCustomer(customerId)
  const normalizedEmail = (customer.email ?? "").trim().toLowerCase()
  if (!normalizedEmail) {
    return res.status(400).json({ message: "Customer email is missing." })
  }

  const authService = req.scope.resolve(Modules.AUTH)
  const { providers, identities } = await getCustomerProviders(
    authService,
    customerId,
    normalizedEmail
  )
  const hasPassword = providers.includes("emailpass")

  if (hasPassword) {
    if (!body.current_password) {
      return res.status(400).json({
        message: "Current password is required to change your password.",
      })
    }

    const authRes = await authService.authenticate("emailpass", {
      body: { email: normalizedEmail, password: body.current_password },
    } as unknown as AuthenticationInput)

    if (!authRes.success) {
      return res.status(401).json({ message: "Current password is incorrect." })
    }

    const updateRes = await authService.updateProvider("emailpass", {
      entity_id: normalizedEmail,
      password: newPassword,
    })
    if (!updateRes.success) {
      return res.status(400).json({
        message: updateRes.error || "Could not update password.",
      })
    }

    return res.status(200).json({ has_password: true })
  }

  // Clean up any orphaned unlinked emailpass identity (e.g. from an earlier blocked registration)
  const orphanIds = identities
    .filter(
      (id) =>
        !id.app_metadata?.customer_id &&
        id.provider_identities?.some((pi) => pi.provider === "emailpass")
    )
    .map((id) => id.id)

  if (orphanIds.length > 0) {
    await authService.deleteAuthIdentities(orphanIds)
  }

  const regRes = await authService.register("emailpass", {
    body: { email: normalizedEmail, password: newPassword },
  } as unknown as AuthenticationInput)

  if (!regRes.success || !regRes.authIdentity) {
    return res.status(400).json({
      message: regRes.error || "Could not set password for this account.",
    })
  }

  await authService.updateAuthIdentities({
    id: regRes.authIdentity.id,
    app_metadata: { customer_id: customerId },
  })

  return res.status(200).json({ has_password: true })
}
