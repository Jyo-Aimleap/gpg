import type { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createInventoryLevelsWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createUserAccountWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateProductsWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"
import { syncCatalogMediaToBucket } from "./upload-media-to-bucket"

interface RegionSeed {
  name: string
  currency_code: string
  countries: string[]
}

const REGIONS: RegionSeed[] = [
  {
    name: "India",
    currency_code: "inr",
    countries: ["in"],
  },
  {
    name: "United States & Rest of World",
    currency_code: "usd",
    countries: ["us", "ca", "sg", "my", "jp", "kr"],
  },
  {
    name: "Eurozone & Europe",
    currency_code: "eur",
    countries: ["de", "fr", "nl", "it", "es", "ie", "be", "at", "ch", "no"],
  },
  {
    name: "United Kingdom",
    currency_code: "gbp",
    countries: ["gb"],
  },
  {
    name: "UAE",
    currency_code: "aed",
    countries: ["ae"],
  },
  {
    name: "Australia",
    currency_code: "aud",
    countries: ["au"],
  },
]

interface ZoneSeed {
  name: string
  countries: string[]
  shippingOptionName: string
  prices: Array<{ currency_code: string; amount: number }>
}

const SERVICE_ZONES: ZoneSeed[] = [
  {
    name: "India Domestic",
    countries: ["in"],
    shippingOptionName: "Standard Shipping (India Domestic)",
    prices: [{ currency_code: "inr", amount: 79 }],
  },
  {
    name: "Middle East & Asia",
    countries: ["ae", "sg", "my", "jp", "kr"],
    shippingOptionName: "Standard Shipping (Middle East & Asia)",
    prices: [
      { currency_code: "aed", amount: 45 },
      { currency_code: "usd", amount: 12 },
    ],
  },
  {
    name: "UK & Europe",
    countries: [
      "gb",
      "de",
      "fr",
      "nl",
      "it",
      "es",
      "ie",
      "be",
      "at",
      "ch",
      "no",
    ],
    shippingOptionName: "Standard Shipping (UK & Europe)",
    prices: [
      { currency_code: "gbp", amount: 12 },
      { currency_code: "eur", amount: 14 },
    ],
  },
  {
    name: "North America",
    countries: ["us", "ca"],
    shippingOptionName: "Standard Shipping (North America)",
    prices: [{ currency_code: "usd", amount: 15 }],
  },
  {
    name: "Australia",
    countries: ["au"],
    shippingOptionName: "Standard Shipping (Australia)",
    prices: [{ currency_code: "aud", amount: 22 }],
  },
]

export default async function seed({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const storeModuleService = container.resolve(Modules.STORE)
  const salesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)
  const regionModuleService = container.resolve(Modules.REGION)
  const stockLocationModuleService = container.resolve(Modules.STOCK_LOCATION)
  const fulfillmentModuleService = container.resolve(Modules.FULFILLMENT)
  const productModuleService = container.resolve(Modules.PRODUCT)
  const apiKeyModuleService = container.resolve(Modules.API_KEY)
  const inventoryModuleService = container.resolve(Modules.INVENTORY)

  logger.info("Seeding Grandpa's Garden store, regions, shipping, and sample product...")

  // 1. Default Sales Channel & Store Currencies
  const [store] = await storeModuleService.listStores()
  let [defaultSalesChannel] = await salesChannelModuleService.listSalesChannels({
    name: "Default Sales Channel",
  })

  if (!defaultSalesChannel) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: {
        salesChannelsData: [{ name: "Default Sales Channel" }],
      },
    })
    defaultSalesChannel = result[0]
  }

  if (store) {
    await updateStoresWorkflow(container).run({
      input: {
        selector: { id: store.id },
        update: {
          default_sales_channel_id: defaultSalesChannel.id,
          supported_currencies: [
            { currency_code: "inr", is_default: true },
            { currency_code: "usd" },
            { currency_code: "eur" },
            { currency_code: "gbp" },
            { currency_code: "aed" },
            { currency_code: "aud" },
          ],
        },
      },
    })
  }

  // 2. Publishable API Key for Astro Storefront
  const existingKeys = await apiKeyModuleService.listApiKeys({
    type: "publishable",
  })
  let publishableKey = existingKeys[0]

  if (!publishableKey) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: {
        api_keys: [
          {
            title: "Astro Storefront",
            type: "publishable",
            created_by: "seed",
          },
        ],
      },
    })
    publishableKey = result[0]

    await linkSalesChannelsToApiKeyWorkflow(container).run({
      input: {
        id: publishableKey.id,
        add: [defaultSalesChannel.id],
      },
    })
  }
  logger.info(`Publishable API Key: ${publishableKey.token}`)

  // 3. Regions (idempotent by name)
  const existingRegions = await regionModuleService.listRegions()
  const existingRegionNames = new Set(existingRegions.map((r) => r.name))
  const regionsToCreate = REGIONS.filter((r) => !existingRegionNames.has(r.name))

  if (regionsToCreate.length > 0) {
    await createRegionsWorkflow(container).run({
      input: {
        regions: regionsToCreate.map((r) => ({
          name: r.name,
          currency_code: r.currency_code,
          countries: r.countries,
          payment_providers: ["pp_system_default"],
        })),
      },
    })
    logger.info(`Created ${regionsToCreate.length} region(s).`)
  }

  // 4. Stock Location ("India Warehouse")
  let [stockLocation] = await stockLocationModuleService.listStockLocations({
    name: "India Warehouse",
  })

  if (!stockLocation) {
    const { result } = await createStockLocationsWorkflow(container).run({
      input: {
        locations: [
          {
            name: "India Warehouse",
            address: {
              city: "Kochi",
              country_code: "IN",
              address_1: "Malabar Spice Hub",
            },
          },
        ],
      },
    })
    stockLocation = result[0]

    await linkSalesChannelsToStockLocationWorkflow(container).run({
      input: {
        id: stockLocation.id,
        add: [defaultSalesChannel.id],
      },
    })

    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
      [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
    })
  }

  // 5. Shipping Profile & Fulfillment Set with 5 Service Zones
  let [shippingProfile] = await fulfillmentModuleService.listShippingProfiles({
    type: "default",
  })

  if (!shippingProfile) {
    const { result } = await createShippingProfilesWorkflow(container).run({
      input: {
        data: [{ name: "Default Shipping Profile", type: "default" }],
      },
    })
    shippingProfile = result[0]
  }

  let [fulfillmentSet] = await fulfillmentModuleService.listFulfillmentSets(
    { name: "India Warehouse Shipping" },
    { relations: ["service_zones"] }
  )

  if (!fulfillmentSet) {
    fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
      name: "India Warehouse Shipping",
      type: "shipping",
      service_zones: SERVICE_ZONES.map((zone) => ({
        name: zone.name,
        geo_zones: zone.countries.map((country_code) => ({
          country_code,
          type: "country" as const,
        })),
      })),
    })

    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
      [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
    })
  }

  const existingShippingOptions =
    await fulfillmentModuleService.listShippingOptions()
  const existingOptionNames = new Set(
    existingShippingOptions.map((o) => o.name)
  )

  const optionsToCreate = SERVICE_ZONES.flatMap((zoneSeed) => {
    if (existingOptionNames.has(zoneSeed.shippingOptionName)) {
      return []
    }
    const serviceZone = fulfillmentSet.service_zones?.find(
      (sz) => sz.name === zoneSeed.name
    )
    if (!serviceZone) {
      return []
    }
    return [
      {
        name: zoneSeed.shippingOptionName,
        price_type: "flat" as const,
        provider_id: "manual_manual",
        service_zone_id: serviceZone.id,
        shipping_profile_id: shippingProfile.id,
        type: {
          label: "Standard",
          description: `Flat-rate shipping for ${zoneSeed.name}`,
          code: "standard",
        },
        prices: zoneSeed.prices,
        rules: [
          {
            attribute: "enabled_in_store",
            value: "true",
            operator: "eq" as const,
          },
          {
            attribute: "is_return",
            value: "false",
            operator: "eq" as const,
          },
        ],
      },
    ]
  })

  if (optionsToCreate.length > 0) {
    await createShippingOptionsWorkflow(container).run({
      input: optionsToCreate,
    })
    logger.info(`Created ${optionsToCreate.length} shipping option(s).`)
  }

  // 6. Categories, Tags & Sample Products (matching storefront catalog)
  let [spicePowdersCategory] =
    await productModuleService.listProductCategories({
      handle: "spice-powders",
    })
  if (!spicePowdersCategory) {
    spicePowdersCategory = await productModuleService.createProductCategories({
      name: "Spice Powders",
      handle: "spice-powders",
      is_active: true,
      is_internal: false,
    })
  }

  const allTagValues = [
    "ground-nutmeg",
    "jaathikka-podi",
    "kerala-spices",
    "malabar-black-pepper-powder",
    "malabar-nutmeg",
    "nutmeg-powder",
    "organic-spices",
    "pure-nutmeg",
  ]
  const existingTags = await productModuleService.listProductTags({
    value: allTagValues,
  })
  const tagByValue = new Map(existingTags.map((t) => [t.value, t]))
  const missingTagValues = allTagValues.filter((v) => !tagByValue.has(v))
  if (missingTagValues.length > 0) {
    const createdTags = await productModuleService.createProductTags(
      missingTagValues.map((value) => ({ value }))
    )
    for (const tag of createdTags) {
      tagByValue.set(tag.value, tag)
    }
  }

  const sampleProducts = [
    {
      title: "Nutmeg Powder",
      handle: "nutmeg-powder",
      description:
        "Authentic Malabar nutmeg powder, traditionally hand-milled to preserve its natural aroma, warmth and rich flavour. Made from carefully selected nutmeg sourced from the certified Malabar region, with no additives or fillers.",
      sku: "GPG-NUTMEG-55G",
      tags: [
        "ground-nutmeg",
        "jaathikka-podi",
        "kerala-spices",
        "malabar-nutmeg",
        "nutmeg-powder",
        "organic-spices",
        "pure-nutmeg",
      ],
      metadata: {
        original_price_inr: 210,
        discount_badge: "-20%",
        weight: "55g Jar",
        benefit_tag: "+ rich malabar aroma",
        card_bg: "#e05336",
        rating_count: "4.9",
        accent_image: "/images/spices/nutmeg.webp",
        highlights: [
          "100% pure single-origin Malabar nutmeg (Jaathikka Podi)",
          "Hand-selected, naturally dried, and small-batch milled",
          "No fillers, colours, anti-caking agents, or preservatives",
        ],
        specialities: [
          { label: "warm malabar aroma", icon: "aroma" },
          { label: "calming bedtime milk", icon: "moon" },
          { label: "payasam & baking", icon: "bowl" },
        ],
      },
      prices: [
        { currency_code: "inr", amount: 169 },
        { currency_code: "usd", amount: 5.99 },
        { currency_code: "eur", amount: 5.49 },
        { currency_code: "gbp", amount: 4.99 },
        { currency_code: "aed", amount: 22 },
        { currency_code: "aud", amount: 8.99 },
      ],
    },
    {
      title: "Black Pepper Powder",
      handle: "black-pepper-powder",
      description:
        "Experience the bold aroma and natural warmth of authentic Malabar black pepper. Grandpa's Garden Black Pepper Powder is made from carefully selected peppercorns and finely ground to preserve its distinctive flavour, making it an essential spice for everyday cooking.",
      sku: "GPG-PEPPER-55G",
      tags: ["malabar-black-pepper-powder", "kerala-spices", "organic-spices"],
      metadata: {
        original_price_inr: 250,
        discount_badge: "-20%",
        weight: "55g Jar",
        benefit_tag: "+ bold piperine warmth",
        card_bg: "#1f6b3a",
        rating_count: "4.9",
        accent_image: "/images/spices/pepper.webp",
        highlights: [
          "Single-origin Malabar peppercorns with rich piperine warmth",
          "Finely ground in small batches for maximum freshness",
          "100% pure — nothing added, ever",
        ],
        specialities: [
          { label: "bold piperine heat", icon: "flame" },
          { label: "natural immunity", icon: "shield" },
          { label: "rasam & stir-fries", icon: "pan" },
        ],
      },
      prices: [
        { currency_code: "inr", amount: 199 },
        { currency_code: "usd", amount: 6.99 },
        { currency_code: "eur", amount: 6.49 },
        { currency_code: "gbp", amount: 5.99 },
        { currency_code: "aed", amount: 26 },
        { currency_code: "aud", amount: 9.99 },
      ],
    },
    {
      title: "Cardamom Powder",
      handle: "cardamom-powder",
      description:
        "Experience the rich aroma and distinctive flavour of authentic Malabar cardamom. Grandpa's Garden Cardamom Powder is made from premium Kerala cardamom and is perfect for adding a naturally fragrant touch to your favourite dishes and beverages.",
      sku: "GPG-CARDAMOM-55G",
      tags: ["kerala-spices", "organic-spices"],
      metadata: {
        original_price_inr: 265,
        discount_badge: "-25%",
        weight: "55g Jar",
        benefit_tag: "+ fragrant green pods",
        card_bg: "#6ab439",
        rating_count: "5.0",
        accent_image: "/images/spices/cardamom.webp",
        highlights: [
          "Aromatic green Kerala cardamom pods, freshly milled",
          "Ideal for chai, payasam, baking, and traditional curries",
          "Sealed tight to lock in essential oils",
        ],
        specialities: [
          { label: "queen of spices", icon: "spark" },
          { label: "chai & filter coffee", icon: "cup" },
          { label: "fresh green pods", icon: "leaf" },
        ],
      },
      prices: [
        { currency_code: "inr", amount: 199 },
        { currency_code: "usd", amount: 6.99 },
        { currency_code: "eur", amount: 6.49 },
        { currency_code: "gbp", amount: 5.99 },
        { currency_code: "aed", amount: 26 },
        { currency_code: "aud", amount: 9.99 },
      ],
    },
  ]

  const existingProducts = await productModuleService.listProducts(
    { handle: sampleProducts.map((p) => p.handle) },
    { relations: ["categories", "tags"] }
  )
  const existingByHandle = new Map(
    existingProducts.map((p) => [p.handle, p])
  )
  const productsToCreate = sampleProducts.filter(
    (p) => !existingByHandle.has(p.handle)
  )

  if (productsToCreate.length > 0) {
    await createProductsWorkflow(container).run({
      input: {
        products: productsToCreate.map((p) => ({
          title: p.title,
          handle: p.handle,
          description: p.description,
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfile.id,
          sales_channels: [{ id: defaultSalesChannel.id }],
          category_ids: [spicePowdersCategory.id],
          tag_ids: p.tags
            .map((t) => tagByValue.get(t)?.id)
            .filter(Boolean) as string[],
          metadata: p.metadata,
          options: [{ title: "Size", values: ["55g Jar"] }],
          variants: [
            {
              title: "55g Jar",
              sku: p.sku,
              manage_inventory: true,
              options: { Size: "55g Jar" },
              prices: p.prices,
            },
          ],
        })),
      },
    })
    logger.info(
      `Created ${productsToCreate.length} product(s): ${productsToCreate.map((p) => p.handle).join(", ")}.`
    )
  }

  // Backfill categories, tags, and storefront metadata on existing seeded products
  const productsToBackfill = existingProducts.filter((existing) => {
    const meta = (existing.metadata || {}) as Record<string, unknown>
    return (
      !meta.card_bg ||
      !(existing.categories && existing.categories.length > 0) ||
      !(existing.tags && existing.tags.length > 0)
    )
  })

  if (productsToBackfill.length > 0) {
    await updateProductsWorkflow(container).run({
      input: {
        products: productsToBackfill.map((existing) => {
          const seedDef = sampleProducts.find(
            (s) => s.handle === existing.handle
          )!
          const currentMeta = (existing.metadata || {}) as Record<
            string,
            unknown
          >
          return {
            id: existing.id,
            category_ids: [spicePowdersCategory.id],
            tag_ids: seedDef.tags
              .map((t) => tagByValue.get(t)?.id)
              .filter(Boolean) as string[],
            metadata: {
              ...seedDef.metadata,
              ...currentMeta,
            },
          }
        }),
      },
    })
    logger.info(
      `Backfilled metadata/categories/tags for ${productsToBackfill.length} existing product(s).`
    )
  }

  // 7. Inventory Levels at India Warehouse (idempotent)
  const { data: inventoryItems } = await query.graph({
    entity: "inventory_item",
    fields: ["id", "sku"],
    filters: { sku: sampleProducts.map((p) => p.sku) },
  })

  if (inventoryItems.length > 0) {
    const existingLevels = await inventoryModuleService.listInventoryLevels({
      inventory_item_id: inventoryItems.map((i) => i.id),
      location_id: stockLocation.id,
    })
    const stockedItemIds = new Set(
      existingLevels.map((l) => l.inventory_item_id)
    )
    const levelsToCreate = inventoryItems
      .filter((item) => !stockedItemIds.has(item.id))
      .map((item) => ({
        inventory_item_id: item.id,
        location_id: stockLocation.id,
        stocked_quantity: 100,
      }))

    if (levelsToCreate.length > 0) {
      await createInventoryLevelsWorkflow(container).run({
        input: { inventory_levels: levelsToCreate },
      })
      logger.info(
        `Stocked 100 units for ${levelsToCreate.length} SKU(s) at India Warehouse.`
      )
    }
  }

  // 8. Optional Admin User Seed (idempotent; only runs when SEED_ADMIN_EMAIL & SEED_ADMIN_PASSWORD are set)
  const seedAdminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase()
  const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD
  if (seedAdminEmail && seedAdminPassword) {
    const userModuleService = container.resolve(Modules.USER)
    const authModuleService = container.resolve(Modules.AUTH)
    const existingUsers = await userModuleService.listUsers({
      email: seedAdminEmail,
    })

    if (existingUsers.length === 0) {
      const reg = await authModuleService.register("emailpass", {
        body: { email: seedAdminEmail, password: seedAdminPassword },
      } as any)
      if (!reg.success || !reg.authIdentity) {
        logger.warn(
          `Could not register auth identity for seed admin ${seedAdminEmail}: ${reg.error ?? "unknown error"}`
        )
      } else {
        await createUserAccountWorkflow(container).run({
          input: {
            authIdentityId: reg.authIdentity.id,
            userData: { email: seedAdminEmail },
          },
        })
        logger.info(`Seeded admin user: ${seedAdminEmail}`)
      }
    } else if (process.env.SEED_ADMIN_RESET === "true") {
      const updateRes = await authModuleService.updateProvider("emailpass", {
        entity_id: seedAdminEmail,
        password: seedAdminPassword,
      })
      if (updateRes.success) {
        logger.info(`Reset password for admin user: ${seedAdminEmail}`)
      } else {
        const reg = await authModuleService.register("emailpass", {
          body: { email: seedAdminEmail, password: seedAdminPassword },
        } as any)
        if (reg.success && reg.authIdentity) {
          await authModuleService.updateAuthIdentities({
            id: reg.authIdentity.id,
            app_metadata: { user_id: existingUsers[0].id },
          })
          logger.info(`Linked & set password for admin user: ${seedAdminEmail}`)
        } else {
          logger.warn(
            `Could not reset password for ${seedAdminEmail}: ${updateRes.error ?? reg.error ?? "unknown error"}`
          )
        }
      }
    } else {
      logger.info(`Admin user ${seedAdminEmail} already exists; skipping.`)
    }
  }

  await syncCatalogMediaToBucket(container)

  logger.info("Seed completed successfully.")
}
