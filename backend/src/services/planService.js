import { env } from '../config/env.js'
import { PLAN_GUIDE_LIMITS } from '../models/constants.js'

export function currentPaddleEnv() {
  return env.PADDLE_ENV === 'production' ? 'production' : 'sandbox'
}

export function billingEnvMatches(user) {
  if (!user) return false
  const stored = user.paddleEnv || (user.paddleCustomerId || user.paddleSubscriptionId ? 'sandbox' : '')
  if (!stored) return true
  return stored === currentPaddleEnv()
}

export function activePlan(user) {
  if (!user) return 'free'
  if (!billingEnvMatches(user)) return 'free'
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
