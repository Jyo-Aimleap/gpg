import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

const DEBOUNCE_MS = 15_000
let rebuildTimer: ReturnType<typeof setTimeout> | null = null

/**
 * Triggers a static storefront rebuild via Railway Deploy Hook whenever catalog
 * products or categories change in Medusa Admin, debounced to coalesce bulk edits.
 */
export default async function storefrontRebuildHandler({
  event,
  container,
}: SubscriberArgs<{ id?: string }>) {
  const hookUrl = process.env.STOREFRONT_DEPLOY_HOOK_URL?.trim()
  if (!hookUrl) {
    return
  }

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  if (rebuildTimer) {
    clearTimeout(rebuildTimer)
  }

  rebuildTimer = setTimeout(async () => {
    rebuildTimer = null
    try {
      const res = await fetch(hookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "medusa-catalog-subscriber",
          event: event.name,
          timestamp: new Date().toISOString(),
        }),
      })
      if (!res.ok) {
        logger.warn(
          `Storefront deploy hook returned HTTP ${res.status} for event "${event.name}".`
        )
        return
      }
      logger.info(
        `Triggered storefront rebuild via deploy hook (last event: ${event.name}).`
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      logger.warn(`Failed to trigger storefront deploy hook: ${msg}`)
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
