import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env.js'
import { AppError } from './AppError.js'

function secret() {
  if (!env.FILE_SIGNING_SECRET) {
    throw new AppError('File signing is not configured.', {
      statusCode: 503,
      code: 'STORAGE_FAILURE',
      retryable: false,
    })
  }
  return env.FILE_SIGNING_SECRET
}

function digest(guideId, asset, expiresAt) {
  return createHmac('sha256', secret()).update(`${guideId}.${asset}.${expiresAt}`).digest('base64url')
}

export function signAssetPath(guideId, asset) {
  const expiresAt = Date.now() + env.SIGNED_URL_TTL_SECONDS * 1000
  const sig = digest(guideId, asset, expiresAt)
  return `/api/guides/${guideId}/assets/${encodeURIComponent(asset)}?exp=${expiresAt}&sig=${sig}`
}

export function verifyAssetSignature(guideId, asset, exp, sig) {
  const expiresAt = Number(exp)
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now() || typeof sig !== 'string' || sig.length < 16) {
    throw new AppError('This download link is invalid or has expired.', {
      statusCode: 401,
      code: 'UNAUTHORIZED',
      retryable: false,
    })
  }

  const expected = digest(guideId, asset, expiresAt)
  const actual = Buffer.from(sig)
  const wanted = Buffer.from(expected)
  if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) {
    throw new AppError('This download link is invalid or has expired.', {
      statusCode: 401,
      code: 'UNAUTHORIZED',
      retryable: false,
    })
  }
}
