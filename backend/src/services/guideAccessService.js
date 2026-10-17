import { AppError } from '../utils/AppError.js'
import { findGuideById } from './guideRepository.js'

export function isGuideExpired(guide, now = new Date()) {
  return Boolean(guide?.expiresAt && new Date(guide.expiresAt) <= now)
}

export async function loadAuthorizedGuide(id, ownerId) {
  const guide = await findGuideById(id)
  if (!guide || isGuideExpired(guide) || !ownerId || guide.ownerId !== ownerId) {
    throw new AppError('Guide not found.', {
      statusCode: 404,
      code: 'NOT_FOUND',
      retryable: false,
    })
  }
  return guide
}

export async function loadGuideForAsset(id) {
  const guide = await findGuideById(id)
  if (!guide || isGuideExpired(guide)) {
    throw new AppError('Guide not found.', {
      statusCode: 404,
      code: 'NOT_FOUND',
      retryable: false,
    })
  }
  return guide
}

export function assetKey(guide, asset) {
  if (asset === 'guide.png') return guide.guideImageKey
  if (asset === 'original.png' || asset === 'parts.png') return guide.originalImageKey
  if (asset === 'assembled.png') return guide.assembledImageKey
  const step = /^step-(\d+)\.png$/.exec(asset)
  if (step) {
    const index = Number(step[1]) - 1
    return guide.stepImageKeys?.[index]
  }
  return null
}
