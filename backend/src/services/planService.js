import { PLAN_GUIDE_LIMITS } from '../models/constants.js'

export function activePlan(user) {
  if (!user) return 'free'
  if (user.plan === 'standard' || user.plan === 'premium') {
    if (user.planExpiresAt && new Date(user.planExpiresAt) <= new Date()) return 'free'
    return user.plan
  }
  return 'free'
}

export function planLimit(plan) {
  return PLAN_GUIDE_LIMITS[plan] ?? PLAN_GUIDE_LIMITS.free
}

export function canUsePdf(user) {
  const plan = activePlan(user)
  return plan === 'standard' || plan === 'premium'
}
