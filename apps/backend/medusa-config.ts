import {
  ContainerRegistrationKeys,
  Modules,
  defineConfig,
  loadEnv,
} from "@medusajs/framework/utils"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

const redisUrl = process.env.REDIS_URL
const isProd = process.env.NODE_ENV === "production"
const jwtSecret = process.env.JWT_SECRET || (isProd ? "" : "supersecret")
const cookieSecret = process.env.COOKIE_SECRET || (isProd ? "" : "supersecret")
if (
  isProd &&
  (!jwtSecret ||
    !cookieSecret ||
    jwtSecret === "supersecret" ||
    cookieSecret === "supersecret")
) {
  throw new Error(
    "JWT_SECRET and COOKIE_SECRET must be set to strong values in production."
  )
}
const googleClientId = process.env.GOOGLE_CLIENT_ID
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET
const googleEnabled = Boolean(googleClientId && googleClientSecret)

const authProviders: Array<{
  resolve: string
  id: string
  options?: Record<string, unknown>
}> = [
  {
    resolve: "@medusajs/medusa/auth-emailpass",
    id: "emailpass",
  },
]

if (googleEnabled) {
  authProviders.push({
    resolve: "@medusajs/medusa/auth-google",
    id: "google",
    options: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      callbackUrl:
        process.env.GOOGLE_CALLBACK_URL ||
        "http://localhost:4321/auth/google/callback",
    },
  })
}

const modules: Array<Record<string, unknown>> = [
  {
    resolve: "@medusajs/medusa/auth",
    dependencies: [Modules.CACHE, ContainerRegistrationKeys.LOGGER],
    options: {
      providers: authProviders,
    },
  },
]

if (redisUrl) {
  modules.push(
    {
      resolve: "@medusajs/medusa/cache-redis",
      options: {
        redisUrl,
      },
    },
    {
      resolve: "@medusajs/medusa/event-bus-redis",
      options: {
        redisUrl,
      },
    },
    {
      resolve: "@medusajs/medusa/locking",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/locking-redis",
            id: "locking-redis",
            is_default: true,
            options: {
              redisUrl,
            },
          },
        ],
      },
    }
  )
}

const bucketName = process.env.BUCKET_NAME || process.env.BUCKET
const bucketEndpoint = process.env.BUCKET_ENDPOINT || process.env.ENDPOINT
const bucketAccessKeyId =
  process.env.BUCKET_ACCESS_KEY_ID || process.env.ACCESS_KEY_ID
const bucketSecretAccessKey =
  process.env.BUCKET_SECRET_ACCESS_KEY || process.env.SECRET_ACCESS_KEY

if (bucketName && bucketEndpoint && bucketAccessKeyId && bucketSecretAccessKey) {
  const publicBackendUrl = (
    process.env.BACKEND_PUBLIC_URL ||
    (process.env.RAILWAY_PUBLIC_DOMAIN
      ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
      : "http://localhost:9000")
  ).replace(/\/+$/, "")

  modules.push({
    resolve: "@medusajs/medusa/file",
    options: {
      providers: [
        {
          resolve: "@medusajs/medusa/file-s3",
          id: "s3",
          options: {
            file_url: (
              process.env.FILE_PUBLIC_URL || `${publicBackendUrl}/media`
            ).replace(/\/+$/, ""),
            access_key_id: bucketAccessKeyId,
            secret_access_key: bucketSecretAccessKey,
            region: process.env.BUCKET_REGION || process.env.REGION || "auto",
            bucket: bucketName,
            endpoint: bucketEndpoint,
            acl: false,
            additional_client_config: {
              forcePathStyle: process.env.BUCKET_FORCE_PATH_STYLE === "true",
            },
          },
        },
      ],
    },
  })
}

export default defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl,
    workerMode: (process.env.MEDUSA_WORKER_MODE || "shared") as
      | "shared"
      | "worker"
      | "server",
    http: {
      storeCors: process.env.STORE_CORS || "http://localhost:4321",
      adminCors:
        process.env.ADMIN_CORS ||
        "http://localhost:9000,http://localhost:5173",
      authCors:
        process.env.AUTH_CORS ||
        "http://localhost:9000,http://localhost:4321,http://localhost:5173",
      jwtSecret,
      cookieSecret,
      authMethodsPerActor: {
        customer: googleEnabled ? ["emailpass", "google"] : ["emailpass"],
        user: ["emailpass"],
      },
    },
  },
  admin: {
    disable: false,
  },
  modules,
})
