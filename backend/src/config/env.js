import { config as loadDotenv } from 'dotenv'
import { z } from 'zod'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

loadDotenv({ path: path.join(backendRoot, '.env') })

const mongoUri = z
  .string()
  .trim()
  .regex(/^mongodb(\+srv)?:\/\//, 'Must be a mongodb:// or mongodb+srv:// URI')

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .optional(),
  MONGODB_URI: z.preprocess((value) => (value === '' || value == null ? undefined : value), mongoUri.optional()),
  GUIDE_RETENTION_HOURS: z.coerce.number().int().min(1).max(24 * 30).default(72),
  USAGE_LIMIT_PER_DAY: z.coerce.number().int().min(1).max(1000).default(5),
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(25).default(8),
  MAX_IMAGE_PIXELS: z.coerce.number().int().min(10_000).max(50_000_000).default(20_000_000),
  RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(10_000).default(10),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).max(24 * 60 * 60 * 1000).default(60 * 60 * 1000),
  OPENAI_API_KEY: z.preprocess((value) => {
    if (value === '' || value == null) return undefined
    const trimmed = String(value).trim()
    return trimmed === '' ? undefined : trimmed
  }, z.string().min(8).optional()),
  VISION_MODEL: z.string().trim().min(1).default('gpt-4.1'),
  VISION_TIMEOUT_MS: z.coerce.number().int().min(5000).max(120000).default(45000),
  IMAGE_GENERATION_MODEL: z.string().trim().min(1).default('gpt-image-1.5'),
  IMAGE_QUALITY: z.enum(['low', 'medium', 'high', 'auto']).default('medium'),
  IMAGE_TIMEOUT_MS: z.coerce.number().int().min(15000).max(180000).default(90000),
  MAX_GUIDE_STEPS: z.coerce.number().int().min(1).max(12).default(6),
  STORAGE_PROVIDER: z.enum(['local', 's3', 'gridfs']).default('local'),
  STORAGE_LOCAL_DIR: z.string().trim().min(1).optional(),
  STORAGE_BUCKET: z.string().trim().min(1).optional(),
  STORAGE_ACCESS_KEY: z.string().trim().min(1).optional(),
  STORAGE_SECRET_KEY: z.string().trim().min(1).optional(),
  STORAGE_REGION: z.string().trim().min(1).default('auto'),
  STORAGE_ENDPOINT: z.preprocess((value) => (value === '' || value == null ? undefined : value), z.string().url().optional()),
  FILE_SIGNING_SECRET: z.preprocess(
    (value) => (value === '' || value == null ? undefined : value),
    z.string().min(16).optional(),
  ),
  SIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(900),
  JWT_SECRET: z.preprocess((value) => {
    if (value === '' || value == null) return undefined
    return String(value).trim() || undefined
  }, z.string().min(16).optional()),
  PADDLE_API_KEY: z.preprocess((value) => {
    if (value === '' || value == null) return undefined
    const trimmed = String(value).trim()
    return trimmed === '' ? undefined : trimmed
  }, z.string().min(8).optional()),
  PADDLE_WEBHOOK_SECRET: z.preprocess((value) => {
    if (value === '' || value == null) return undefined
    const trimmed = String(value).trim()
    return trimmed === '' ? undefined : trimmed
  }, z.string().min(8).optional()),
  PADDLE_CLIENT_TOKEN: z.preprocess((value) => {
    if (value === '' || value == null) return undefined
    const trimmed = String(value).trim()
    return trimmed === '' ? undefined : trimmed
  }, z.string().min(8).optional()),
  PADDLE_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  PADDLE_PRICE_STANDARD: z.preprocess((value) => {
    if (value === '' || value == null) return undefined
    const trimmed = String(value).trim()
    return trimmed === '' ? undefined : trimmed
  }, z.string().min(3).optional()),
  PADDLE_PRICE_PREMIUM: z.preprocess((value) => {
    if (value === '' || value == null) return undefined
    const trimmed = String(value).trim()
    return trimmed === '' ? undefined : trimmed
  }, z.string().min(3).optional()),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('; ')
  throw new Error(`Invalid environment configuration: ${details}`)
}

if (parsed.data.NODE_ENV === 'production' && parsed.data.STORAGE_PROVIDER === 'local') {
  throw new Error(
    'Invalid environment configuration: STORAGE_PROVIDER must be gridfs or s3 in production (Render disk is wiped on deploy).',
  )
}

if (
  parsed.data.NODE_ENV === 'production' &&
  parsed.data.STORAGE_PROVIDER === 's3' &&
  (!parsed.data.STORAGE_BUCKET || !parsed.data.STORAGE_ACCESS_KEY || !parsed.data.STORAGE_SECRET_KEY)
) {
  throw new Error(
    'Invalid environment configuration: STORAGE_BUCKET, STORAGE_ACCESS_KEY, and STORAGE_SECRET_KEY are required when STORAGE_PROVIDER=s3.',
  )
}

export const env = Object.freeze({
  ...parsed.data,
  LOG_LEVEL: parsed.data.LOG_LEVEL ?? (parsed.data.NODE_ENV === 'production' ? 'info' : 'debug'),
  FILE_SIGNING_SECRET:
    parsed.data.FILE_SIGNING_SECRET ??
    (parsed.data.NODE_ENV === 'production' ? undefined : 'dev-file-signing-secret'),
  JWT_SECRET:
    parsed.data.JWT_SECRET ??
    (parsed.data.NODE_ENV === 'production' ? undefined : 'dev-jwt-signing-secret'),
})
