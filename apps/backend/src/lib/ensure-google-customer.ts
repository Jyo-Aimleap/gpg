import type { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createCustomerAccountWorkflow } from "@medusajs/medusa/core-flows"

export interface EnsureGoogleCustomerInput {
  container: MedusaContainer
  authIdentityId: string
  email: string
  firstName?: string
  lastName?: string
}

/**
 * Ensures a Medusa Customer account exists and is linked to the Google AuthIdentity.
 */
export async function ensureGoogleCustomer({
  container,
  authIdentityId,
  email,
  firstName = "",
  lastName = "",
}: EnsureGoogleCustomerInput) {
  const normalizedEmail = email.trim().toLowerCase()
  const customerModuleService = container.resolve(Modules.CUSTOMER)
  const existingCustomers = await customerModuleService.listCustomers({
    email: normalizedEmail,
    has_account: true,
  })

  if (existingCustomers.length > 0) {
    const existing = existingCustomers[0]
    const authModuleService = container.resolve(Modules.AUTH)
    await authModuleService.updateAuthIdentities({
      id: authIdentityId,
      app_metadata: { customer_id: existing.id },
    })
    return existing
  }

  const { result: customer } = await createCustomerAccountWorkflow(container).run({
    input: {
      authIdentityId,
      customerData: {
        email: normalizedEmail,
        first_name: firstName,
        last_name: lastName,
        has_account: true,
      },
    },
  })

  return customer
}
