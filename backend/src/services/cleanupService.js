import { logger } from '../utils/logger.js'
import { deleteGuideById, findExpiredGuides } from './guideRepository.js'
import { deleteObjects } from './storageService.js'

export function storageKeysFor(guide) {
  return [
    guide.originalImageKey,
    guide.assembledImageKey,
    guide.guideImageKey,
    ...(guide.stepImageKeys || []),
  ].filter(Boolean)
}

export async function deleteGuideAndFiles(guide) {
  await deleteObjects(storageKeysFor(guide))
  await deleteGuideById(guide.id)
}

export async function cleanupExpiredGuides() {
  const expired = await findExpiredGuides()
  let deleted = 0

  for (const guide of expired) {
    try {
      await deleteGuideAndFiles(guide)
      deleted += 1
    } catch (error) {
      logger.warn({ guideId: guide.id, err: { name: error.name, message: error.message } }, 'Failed to clean up expired guide')
    }
  }

  return { scanned: expired.length, deleted }
}
