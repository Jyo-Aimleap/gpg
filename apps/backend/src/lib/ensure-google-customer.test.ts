import assert from "node:assert/strict"
import test from "node:test"
import { Modules } from "@medusajs/framework/utils"
import { ensureGoogleCustomer } from "./ensure-google-customer"
import { normalizePhone } from "./normalize-phone"

test("links existing registered customer to Google authIdentity (case-insensitive)", async () => {
  const updated: unknown[] = []
  const queriedEmails: string[] = []
  const container = {
    resolve(token: string) {
      if (token === Modules.CUSTOMER) {
        return {
          listCustomers: async (filter: { email: string }) => {
            queriedEmails.push(filter.email)
            return [{ id: "cus_123", email: "a@b.com", has_account: true }]
          },
        }
      }
      if (token === Modules.AUTH) {
        return {
          updateAuthIdentities: async (arg: unknown) => {
            updated.push(arg)
          },
        }
      }
      throw new Error(`Unexpected token: ${token}`)
    },
  } as any

  const result = await ensureGoogleCustomer({
    container,
    authIdentityId: "auth_456",
    email: "  A@B.COM ",
  })

  assert.equal(result.id, "cus_123")
  assert.deepEqual(queriedEmails, ["a@b.com"])
  assert.deepEqual(updated, [
    { id: "auth_456", app_metadata: { customer_id: "cus_123" } },
  ])
})

test("normalizePhone formats 10-digit IN and E.164 numbers", () => {
  assert.equal(normalizePhone(""), "")
  assert.equal(normalizePhone("98765 43210"), "+919876543210")
  assert.equal(normalizePhone("09876543210"), "+919876543210")
  assert.equal(normalizePhone("+1 (415) 555-2671"), "+14155552671")
  assert.equal(normalizePhone("abc"), null)
})
