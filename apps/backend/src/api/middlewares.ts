import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { defineMiddlewares } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import path from "path"

const MIME_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
}

function getContentType(key: string): string {
  const ext = path.extname(key.split("?")[0]).toLowerCase()
  return MIME_TYPES[ext] || "application/octet-stream"
}

/**
 * Public media streaming middleware for Railway Storage Bucket objects.
 * Serves /media/* with long-lived immutable cache headers so browsers,
 * Google Shopping crawlers, and Cloudflare Edge CDN can fetch product images
 * directly without expiring presigned URLs or publishable API keys.
 */
async function serveBucketMedia(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return next()
  }

  const requestPath = (req.originalUrl || req.url || req.path || "").split("?")[0]
  const rawPath = requestPath.replace(/^\/+media\/+/, "").replace(/^\/+/, "")
  let key: string
  try {
    key = decodeURIComponent(rawPath)
  } catch {
    return res.status(400).json({ message: "Invalid media key." })
  }

  if (!key || key.includes("..")) {
    return res.status(400).json({ message: "Invalid media key." })
  }

  try {
    const fileModuleService = req.scope.resolve(Modules.FILE)
    const stream = await fileModuleService.getDownloadStream(key)

    res.setHeader("Content-Type", getContentType(key))
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable")
    res.setHeader("X-Content-Type-Options", "nosniff")

    if (req.method === "HEAD") {
      stream.destroy()
      return res.status(200).end()
    }

    stream.on("error", (err) => {
      const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
      logger.warn(`Media stream error for key "${key}": ${err.message}`)
      if (!res.headersSent) {
        res.status(404).json({ message: "Media not found." })
      } else {
        res.end()
      }
    })

    stream.pipe(res)
  } catch {
    if (!res.headersSent) {
      return res.status(404).json({ message: "Media not found." })
    }
  }
}

export default defineMiddlewares({
  routes: [
    {
      matcher: "/media/*",
      middlewares: [serveBucketMedia],
    },
  ],
})
