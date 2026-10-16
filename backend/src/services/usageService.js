import { isDbConnected } from '../config/db.js'
import { GUIDE_GENERATION_LIMIT } from '../models/constants.js'
import { GenerationUsage } from '../models/GenerationUsage.js'
import { countCompletedGuides } from './guideRepository.js'
import { activePlan, planLimit } from './planService.js'
import { AppError } from '../utils/AppError.js'

export function currentPeriod(date = new Date()) {
  return date.toISOString().slice(0, 10)
}

export function quotaPayload(used, limit = GUIDE_GENERATION_LIMIT) {
  const guidesUsed = Math.max(0, Number(used) || 0)
  const guidesLimit = Math.max(0, Number(limit) || GUIDE_GENERATION_LIMIT)
  return {
    guidesUsed,
    guidesLimit,
    remainingGenerations: Math.max(0, guidesLimit - guidesUsed),
  }
}

export async function countMonthSuccess(ownerId, date = new Date()) {
  if (!ownerId) return 0
  const prefix = date.toISOString().slice(0, 7)
  if (!isDbConnected()) return await countCompletedGuides(ownerId)

  const rows = await GenerationUsage.find({
    ownerId,
    period: { $gte: `${prefix}-01`, $lte: `${prefix}-31` },
  }).lean()
  return rows.reduce((total, row) => total + (row.successfulGenerations || 0), 0)
}

export async function getQuotaForUser(ownerId, user) {
  const plan = activePlan(user)
  const limit = planLimit(plan)
  const used =
    plan === 'free' ? await countSuccessfulGenerations(ownerId) : await countMonthSuccess(ownerId)
  return { plan, ...quotaPayload(used, limit) }
}

export async function getUsage(ownerId, period = currentPeriod()) {
  return GenerationUsage.findOne({ ownerId, period }).lean()
}

export async function countSuccessfulGenerations(ownerId) {
  if (!ownerId) return 0

  const completed = await countCompletedGuides(ownerId)
  if (!isDbConnected()) return completed

  const [usage] = await GenerationUsage.aggregate([
    { $match: { ownerId } },
    { $group: { _id: null, total: { $sum: '$successfulGenerations' } } },
  ])
  return Math.max(completed, usage?.total ?? 0)
}

export async function assertGenerationAllowed(ownerId, user) {
  const quota = await getQuotaForUser(ownerId, user)
  if (quota.remainingGenerations > 0) return quota

  throw new AppError(
    quota.plan === 'free'
      ? 'This account already used its one free guide.'
      : `This ${quota.plan} plan has no guides left this month.`,
    {
      statusCode: 403,
      code: 'GUIDE_LIMIT_REACHED',
      retryable: false,
    },
  )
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

export async function transferUsage(fromOwnerId, toOwnerId) {
  if (!isDbConnected() || !fromOwnerId || !toOwnerId || fromOwnerId === toOwnerId) return

  const rows = await GenerationUsage.find({ ownerId: fromOwnerId })
  for (const row of rows) {
    await GenerationUsage.findOneAndUpdate(
      { ownerId: toOwnerId, period: row.period },
      {
        $inc: {
          successfulGenerations: row.successfulGenerations || 0,
          failedGenerations: row.failedGenerations || 0,
        },
        $setOnInsert: { ownerId: toOwnerId, period: row.period },
      },
      { upsert: true },
    )
  }
  await GenerationUsage.deleteMany({ ownerId: fromOwnerId })
}
