import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

const DEBOUNCE_MS = 15_000
const RAILWAY_GRAPHQL_URL = "https://backboard.railway.com/graphql/v2"
let rebuildTimer: ReturnType<typeof setTimeout> | null = null

async function triggerStorefrontDeploy(eventName: string): Promise<string | null> {
  const hookUrl = process.env.STOREFRONT_DEPLOY_HOOK_URL?.trim()
  if (hookUrl) {
    const res = await fetch(hookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "medusa-catalog-subscriber",
        event: eventName,
        timestamp: new Date().toISOString(),
      }),
    })
    if (!res.ok) {
      throw new Error(`Deploy hook returned HTTP ${res.status}`)
    }
    return "webhook"
  }

  const projectToken = process.env.RAILWAY_PROJECT_TOKEN?.trim()
  const serviceId = process.env.RAILWAY_STOREFRONT_SERVICE_ID?.trim()
  const environmentId = process.env.RAILWAY_ENVIRONMENT_ID?.trim()

  if (projectToken && serviceId && environmentId) {
    const res = await fetch(RAILWAY_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Project-Access-Token": projectToken,
      },
      body: JSON.stringify({
        query:
          "mutation ($serviceId: String!, $environmentId: String!) { serviceInstanceRedeploy(serviceId: $serviceId, environmentId: $environmentId) }",
        variables: { serviceId, environmentId },
      }),
    })
    if (!res.ok) {
      throw new Error(`Railway GraphQL returned HTTP ${res.status}`)
    }
    const body = (await res.json()) as { errors?: Array<{ message: string }> }
    if (body.errors?.length) {
      throw new Error(body.errors.map((e) => e.message).join("; "))
    }
    return "railway-graphql"
  }

  return null
}

/**
 * Triggers a static storefront rebuild whenever catalog products or categories
 * change in Medusa Admin, debounced to coalesce bulk edits.
 */
export default async function storefrontRebuildHandler({
  event,
  container,
}: SubscriberArgs<{ id?: string }>) {
  const hasWebhook = Boolean(process.env.STOREFRONT_DEPLOY_HOOK_URL?.trim())
  const hasRailway = Boolean(
    process.env.RAILWAY_PROJECT_TOKEN?.trim() &&
      process.env.RAILWAY_STOREFRONT_SERVICE_ID?.trim() &&
      process.env.RAILWAY_ENVIRONMENT_ID?.trim()
  )
  if (!hasWebhook && !hasRailway) {
    return
  }

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  if (rebuildTimer) {
    clearTimeout(rebuildTimer)
  }

  rebuildTimer = setTimeout(async () => {
    rebuildTimer = null
    try {
      const mode = await triggerStorefrontDeploy(event.name)
      if (mode) {
        logger.info(
          `Triggered storefront rebuild via ${mode} (last event: ${event.name}).`
        )
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      logger.warn(`Failed to trigger storefront rebuild: ${msg}`)
    }
  }, DEBOUNCE_MS)
}

export const config: SubscriberConfig = {
  event: [
    "product.created",
    "product.updated",
    "product.deleted",
    "product-category.created",
    "product-category.updated",
    "product-category.deleted",
  ],
}
