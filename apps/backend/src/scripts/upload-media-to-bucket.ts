import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows"
import fs from "fs"
import path from "path"

interface MediaMapping {
  handle: string
  jarFile: string
  spiceFile: string
  uploadJarKey: string
  uploadSpiceKey: string
}

const PRODUCT_MEDIA: MediaMapping[] = [
  {
    handle: "nutmeg-powder",
    jarFile: "jars/nutmeg.webp",
    spiceFile: "spices/nutmeg.webp",
    uploadJarKey: "jars/nutmeg-powder.webp",
    uploadSpiceKey: "spices/nutmeg.webp",
  },
  {
    handle: "black-pepper-powder",
    jarFile: "jars/pepper.webp",
    spiceFile: "spices/pepper.webp",
    uploadJarKey: "jars/black-pepper-powder.webp",
    uploadSpiceKey: "spices/black-pepper.webp",
  },
  {
    handle: "cardamom-powder",
    jarFile: "jars/cardamom.webp",
    spiceFile: "spices/cardamom.webp",
    uploadJarKey: "jars/cardamom-powder.webp",
    uploadSpiceKey: "spices/cardamom.webp",
  },
]

function resolveStorefrontImagesDir(): string {
  const candidates = [
    process.env.STOREFRONT_IMAGES_DIR,
    path.resolve(process.cwd(), "assets/catalog-images"),
    path.resolve(process.cwd(), "../storefront/public/images"),
    path.resolve(process.cwd(), "apps/storefront/public/images"),
  ].filter(Boolean) as string[]

  for (const dir of candidates) {
    if (fs.existsSync(dir)) {
      return dir
    }
  }

  throw new Error(
    `Could not locate storefront images directory. Checked: ${candidates.join(", ")}`
  )
}

/**
 * Uploads product catalog images (jars & spices) to the configured Medusa File
 * Provider (Railway Bucket) and attaches their /media/* URLs to each product.
 * When `force` is false (default during preDeploy seed), products that already
 * have a /media/ thumbnail are skipped so repeated deploys are instant and idempotent.
 */
export async function syncCatalogMediaToBucket(
  container: ExecArgs["container"],
  opts: { force?: boolean } = {}
) {
  const bucketConfigured = Boolean(
    (process.env.BUCKET_NAME || process.env.BUCKET) &&
      (process.env.BUCKET_ENDPOINT || process.env.ENDPOINT)
  )
  if (!bucketConfigured) {
    return
  }

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const fileModuleService = container.resolve(Modules.FILE)
  const productModuleService = container.resolve(Modules.PRODUCT)

  const imagesDir = resolveStorefrontImagesDir()
  logger.info(`Checking catalog media in ${imagesDir}...`)

  for (const mapping of PRODUCT_MEDIA) {
    const [product] = await productModuleService.listProducts(
      { handle: mapping.handle },
      { relations: ["images"] }
    )

    if (!product) {
      logger.warn(`Product with handle "${mapping.handle}" not found; skipping.`)
      continue
    }

    const existingMeta = (product.metadata || {}) as Record<string, unknown>
    const alreadyMigrated =
      !opts.force &&
      typeof product.thumbnail === "string" &&
      product.thumbnail.includes("/media/") &&
      typeof existingMeta.accent_image === "string" &&
      existingMeta.accent_image.includes("/media/")

    if (alreadyMigrated) {
      continue
    }

    const jarPath = path.join(imagesDir, mapping.jarFile)
    const spicePath = path.join(imagesDir, mapping.spiceFile)

    if (!fs.existsSync(jarPath) || !fs.existsSync(spicePath)) {
      logger.warn(
        `Missing image files for "${mapping.handle}" (${jarPath}, ${spicePath}); skipping.`
      )
      continue
    }

    const [jarUploaded, spiceUploaded] = await fileModuleService.createFiles([
      {
        filename: mapping.uploadJarKey,
        mimeType: "image/webp",
        content: fs.readFileSync(jarPath).toString("base64"),
        access: "public",
      },
      {
        filename: mapping.uploadSpiceKey,
        mimeType: "image/webp",
        content: fs.readFileSync(spicePath).toString("base64"),
        access: "public",
      },
    ])

    await updateProductsWorkflow(container).run({
      input: {
        products: [
          {
            id: product.id,
            thumbnail: jarUploaded.url,
            images: [{ url: jarUploaded.url }],
            metadata: {
              ...existingMeta,
              accent_image: spiceUploaded.url,
            },
          },
        ],
      },
    })

    logger.info(
      `Updated "${mapping.handle}" -> thumbnail: ${jarUploaded.url}, accent_image: ${spiceUploaded.url}`
    )
  }

  logger.info("Catalog media sync complete.")
}

export default async function uploadMediaToBucket({ container }: ExecArgs) {
  await syncCatalogMediaToBucket(container, { force: true })
}
