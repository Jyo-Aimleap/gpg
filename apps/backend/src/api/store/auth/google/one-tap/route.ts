import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  ContainerRegistrationKeys,
  Modules,
  generateJwtToken,
} from "@medusajs/framework/utils"
import { OAuth2Client } from "google-auth-library"
import { ensureGoogleCustomer } from "../../../../../lib/ensure-google-customer"

const googleClient = new OAuth2Client()

/**
 * Verifies a Google One Tap ID token (credential), auto-creates/links
 * the Medusa customer account, and returns a standard Medusa customer JWT.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const clientId = process.env.GOOGLE_CLIENT_ID
  if (!clientId) {
    return res.status(501).json({
      message: "Google login is not configured (missing GOOGLE_CLIENT_ID).",
    })
  }

  const body = (req.body || {}) as { credential?: string }
  if (!body.credential) {
    return res.status(400).json({
      message: "Missing Google ID token `credential`.",
    })
  }

  let payload:
    | {
        email?: string
        email_verified?: boolean
        given_name?: string
        family_name?: string
        sub?: string
      }
    | undefined

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: body.credential,
      audience: clientId,
    })
    payload = ticket.getPayload()
  } catch (err) {
    console.error("[google-one-tap] verifyIdToken failed:", err)
    return res.status(401).json({
      message: "Invalid or expired Google ID token.",
    })
  }

  if (!payload?.email || !payload.email_verified) {
    return res.status(401).json({
      message: "Google account email is missing or unverified.",
    })
  }

  const normalizedEmail = payload.email.trim().toLowerCase()
  const authModuleService = req.scope.resolve(Modules.AUTH)
  const existingIdentities = await authModuleService.listAuthIdentities({
    provider_identities: {
      entity_id: normalizedEmail,
      provider: "google",
    },
  })

  let authIdentity = existingIdentities[0]
  if (!authIdentity) {
    authIdentity = await authModuleService.createAuthIdentities({
      provider_identities: [
        {
          entity_id: normalizedEmail,
          provider: "google",
          user_metadata: {
            email: normalizedEmail,
            given_name: payload.given_name ?? "",
            family_name: payload.family_name ?? "",
            sub: payload.sub ?? "",
          },
        },
      ],
    })
  }

  const customer = await ensureGoogleCustomer({
    container: req.scope,
    authIdentityId: authIdentity.id,
    email: normalizedEmail,
    firstName: payload.given_name ?? "",
    lastName: payload.family_name ?? "",
  })

  const configModule = req.scope.resolve(
    ContainerRegistrationKeys.CONFIG_MODULE
  )
  const { jwtSecret, jwtOptions } = configModule.projectConfig.http

  const token = generateJwtToken(
    {
      actor_id: customer.id,
      actor_type: "customer",
      auth_identity_id: authIdentity.id,
      app_metadata: {
        customer_id: customer.id,
      },
    },
    {
      secret: jwtSecret,
      expiresIn: (jwtOptions?.expiresIn as string | undefined) || "7d",
    }
  )

  return res.status(200).json({ token })
}
