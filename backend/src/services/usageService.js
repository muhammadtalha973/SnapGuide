import { env } from '../config/env.js'
import { GenerationUsage } from '../models/GenerationUsage.js'
import { AppError } from '../utils/AppError.js'

export function currentPeriod(date = new Date()) {
  return date.toISOString().slice(0, 10)
}

export async function getUsage(ownerId, period = currentPeriod()) {
  return GenerationUsage.findOne({ ownerId, period }).lean()
}

export async function assertGenerationAllowed(ownerId) {
  const usage = await getUsage(ownerId)
  const used = usage?.successfulGenerations ?? 0

  if (used >= env.USAGE_LIMIT_PER_DAY) {
    throw new AppError('Daily generation limit reached. Try again tomorrow.', {
      statusCode: 429,
      code: 'RATE_LIMIT_EXCEEDED',
      retryable: true,
    })
  }
}

export async function incrementUsage(ownerId, { success }) {
  const period = currentPeriod()
  const field = success ? 'successfulGenerations' : 'failedGenerations'

  return GenerationUsage.findOneAndUpdate(
    { ownerId, period },
    {
      $inc: { [field]: 1 },
      $setOnInsert: { ownerId, period },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  )
}
