import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

export function createRateLimit({
  windowMs = env.RATE_LIMIT_WINDOW_MS,
  max = env.RATE_LIMIT_MAX,
  skip = () => env.NODE_ENV === 'test',
} = {}) {
  const hits = new Map()

  return function rateLimit(req, res, next) {
    if (skip(req)) {
      next()
      return
    }

    const now = Date.now()
    const key = req.ip || req.socket?.remoteAddress || 'unknown'
    const bucket = hits.get(key)

    if (!bucket || now >= bucket.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs })
      next()
      return
    }

    bucket.count += 1
    if (bucket.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
      res.setHeader('Retry-After', String(retryAfterSeconds))
      next(
        new AppError('Too many generation requests. Please wait and try again.', {
          statusCode: 429,
          code: 'RATE_LIMIT_EXCEEDED',
          retryable: true,
        }),
      )
      return
    }

    next()
  }
}

export const generateRateLimit = createRateLimit()
