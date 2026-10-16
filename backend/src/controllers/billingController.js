import { z } from 'zod'
import {
  confirmCheckoutSession,
  createCheckoutSession,
  handlePaddleWebhook,
  paddleBrowserConfig,
} from '../services/billingService.js'
import { findUserById, toPublicUser } from '../services/authService.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const checkoutSchema = z.object({
  plan: z.enum(['standard', 'premium']),
})

const confirmSchema = z.object({
  sessionId: z.string().trim().min(8).max(256),
})

export const createCheckout = asyncHandler(async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body)
  if (!parsed.success) {
    throw new AppError('Choose Standard or Premium.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
    })
  }
  const checkout = await createCheckoutSession(req.user, parsed.data.plan)
  res.status(200).json({ success: true, ...checkout })
})

export const billingConfig = asyncHandler(async (_req, res) => {
  res.status(200).json({ success: true, paddle: paddleBrowserConfig() })
})

export const confirmCheckout = asyncHandler(async (req, res) => {
  const parsed = confirmSchema.safeParse(req.body)
  if (!parsed.success) {
    throw new AppError('Checkout could not be confirmed.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
    })
  }
  await confirmCheckoutSession(req.user, parsed.data.sessionId)
  const fresh = await findUserById(String(req.user.id || req.user._id))
  res.status(200).json({ success: true, user: await toPublicUser(fresh || req.user) })
})

export const paddleWebhook = asyncHandler(async (req, res) => {
  const signature = req.get('paddle-signature')
  await handlePaddleWebhook(req.body, signature)
  res.status(200).json({ received: true })
})
