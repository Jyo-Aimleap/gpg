import { MedusaError, Modules } from "@medusajs/framework/utils"
import { updateCustomersWorkflow } from "@medusajs/medusa/core-flows"
import { normalizePhone } from "../../lib/normalize-phone"

/**
 * Enforces normalized E.164 phone uniqueness across registered customer accounts
 * so a future Mobile OTP login can unambiguously resolve one Customer by phone.
 */
updateCustomersWorkflow.hooks.customersUpdated(
  async ({ customers }, { container }) => {
    const list = Array.isArray(customers) ? customers : [customers]
    const customerService = container.resolve(Modules.CUSTOMER)

    for (const customer of list) {
      if (!customer?.has_account || !customer.phone) continue

      const normalized = normalizePhone(customer.phone)
      if (normalized === null) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "Please enter a valid mobile number (e.g. +919876543210 or 10-digit number)."
        )
      }

      if (normalized !== customer.phone) {
        await customerService.updateCustomers(customer.id, { phone: normalized })
      }

      const matches = await customerService.listCustomers({
        phone: normalized,
        has_account: true,
      } as Record<string, unknown>)
      if (matches.some((m) => m.id !== customer.id)) {
        throw new MedusaError(
          MedusaError.Types.DUPLICATE_ERROR,
          "This mobile number is already linked to another account."
        )
      }
    }
  }
)
