import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { billingEnvMatches, currentPaddleEnv } from './planService.js'
import { AppError } from '../utils/AppError.js'

function paddleBase() {
  return env.PADDLE_ENV === 'production' ? 'https://api.paddle.com' : 'https://sandbox-api.paddle.com'
}

function requirePaddle() {
  if (!env.PADDLE_API_KEY) {
    throw new AppError('Add PADDLE_API_KEY to backend/.env and restart the API.', {
      statusCode: 503,
      code: 'BILLING_UNAVAILABLE',
      retryable: true,
    })
  }
}

function priceIdForPlan(plan) {
  if (plan === 'premium') return env.PADDLE_PRICE_PREMIUM
  if (plan === 'standard') return env.PADDLE_PRICE_STANDARD
  return ''
}

function planFromPriceId(priceId) {
  if (priceId && priceId === env.PADDLE_PRICE_PREMIUM) return 'premium'
  if (priceId && priceId === env.PADDLE_PRICE_STANDARD) return 'standard'
  return ''
}

async function paddleRequest(path, { method = 'GET', body } = {}) {
  requirePaddle()
  const response = await fetch(`${paddleBase()}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env.PADDLE_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const fieldErrors = Array.isArray(payload?.error?.errors)
      ? payload.error.errors
          .map((item) => [item.field, item.message].filter(Boolean).join(': '))
          .filter(Boolean)
          .join('; ')
      : ''
    const detail = fieldErrors || payload?.error?.detail || payload?.error?.documentation_url || 'Paddle request failed.'
    throw new AppError(detail, {
      statusCode: response.status >= 400 && response.status < 500 ? 400 : 502,
      code: 'BILLING_UNAVAILABLE',
      retryable: response.status >= 500,
    })
  }
  return payload.data
}

export async function createCheckoutSession(user, plan) {
  if (plan !== 'standard' && plan !== 'premium') {
    throw new AppError('Choose Standard or Premium.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
    })
  }

  const priceId = priceIdForPlan(plan)
  if (!priceId) {
    const key = plan === 'premium' ? 'PADDLE_PRICE_PREMIUM' : 'PADDLE_PRICE_STANDARD'
    throw new AppError(`Add ${key} (pri_...) to backend/.env and restart the API.`, {
      statusCode: 503,
      code: 'BILLING_UNAVAILABLE',
      retryable: true,
    })
  }
  if (priceId.startsWith('pro_')) {
    throw new AppError('Use the Paddle price id (pri_...), not the product id (pro_...).', {
      statusCode: 503,
      code: 'BILLING_UNAVAILABLE',
      retryable: true,
    })
  }

  const userId = String(user.id || user._id)
  const body = {
    items: [{ price_id: priceId, quantity: 1 }],
    collection_mode: 'automatic',
    custom_data: { userId, plan },
  }
  if (user.paddleCustomerId && billingEnvMatches(user)) body.customer_id = user.paddleCustomerId

  const transaction = await paddleRequest('/transactions', { method: 'POST', body })
  const transactionId = transaction?.id || ''
  const url = hostedCheckoutUrl(transaction?.checkout?.url)
  if (!transactionId) {
    throw new AppError('Checkout could not be started.', {
      statusCode: 502,
      code: 'BILLING_UNAVAILABLE',
      retryable: true,
    })
  }
  return { url, transactionId }
}

export function paddleBrowserConfig() {
  return {
    environment: env.PADDLE_ENV === 'production' ? 'production' : 'sandbox',
    clientToken: env.PADDLE_CLIENT_TOKEN || '',
    prices: {
      standard: env.PADDLE_PRICE_STANDARD || '',
      premium: env.PADDLE_PRICE_PREMIUM || '',
    },
  }
}

function checkoutReturnUrl() {
  const origin = String(env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '')
  return `${origin}/pricing`
}

function hostedCheckoutUrl(paddleUrl) {
  if (!paddleUrl) return ''
  try {
    const next = new URL(paddleUrl)
    const app = new URL(checkoutReturnUrl())
    if (next.hostname === 'localhost' || next.hostname === '127.0.0.1') {
      next.protocol = app.protocol
      next.port = app.port
    }
    return next.toString()
  } catch {
    return paddleUrl
  }
}

async function applySubscription({ userId, customerId, subscriptionId, priceId, plan, periodEnd }) {
  if (!userId) return
  const nextPlan = plan || planFromPriceId(priceId) || 'standard'
  await User.updateOne(
    { _id: userId },
    {
      plan: nextPlan === 'premium' ? 'premium' : 'standard',
      planExpiresAt: periodEnd || null,
      paddleCustomerId: customerId || '',
      paddleSubscriptionId: subscriptionId || '',
      paddlePriceId: priceId || '',
      paddleEnv: currentPaddleEnv(),
    },
  )
}

async function clearSubscription(userId) {
  if (!userId) return
  await User.updateOne(
    { _id: userId },
    {
      plan: 'free',
      planExpiresAt: null,
      paddleSubscriptionId: '',
      paddlePriceId: '',
    },
  )
}

function periodEndFromSubscription(subscription) {
  const end = subscription?.current_billing_period?.ends_at
  return end ? new Date(end) : null
}

function customData(entity) {
  return entity?.custom_data || {}
}

async function applyFromTransaction(transaction) {
  const userId = customData(transaction).userId
  const plan = customData(transaction).plan
  const priceId = transaction?.items?.[0]?.price?.id || transaction?.items?.[0]?.price_id || ''
  const customerId =
    typeof transaction.customer_id === 'string' ? transaction.customer_id : transaction.customer?.id || ''
  let subscription = null
  const subscriptionId =
    typeof transaction.subscription_id === 'string'
      ? transaction.subscription_id
      : transaction.subscription?.id || ''
  if (subscriptionId) {
    subscription = await paddleRequest(`/subscriptions/${subscriptionId}`)
  }
  await applySubscription({
    userId,
    customerId: customerId || subscription?.customer_id || '',
    subscriptionId: subscription?.id || subscriptionId,
    priceId: priceId || subscription?.items?.[0]?.price?.id || '',
    plan: plan || customData(subscription).plan,
    periodEnd: periodEndFromSubscription(subscription),
  })
}

export async function confirmCheckoutSession(user, transactionId) {
  const transaction = await paddleRequest(`/transactions/${transactionId}`)
  const userId = String(user.id || user._id)
  const owner = customData(transaction).userId
  if (owner && owner !== userId) {
    throw new AppError('This checkout does not belong to your account.', {
      statusCode: 403,
      code: 'UNAUTHORIZED',
      retryable: false,
    })
  }
  const paid = ['completed', 'paid', 'billed'].includes(transaction.status)
  if (!paid) {
    throw new AppError('Payment is not complete yet.', {
      statusCode: 409,
      code: 'BILLING_INCOMPLETE',
      retryable: true,
    })
  }
  await applyFromTransaction(transaction)
}

function verifyPaddleSignature(rawBody, signatureHeader, secret) {
  if (!signatureHeader || !secret) return false
  const parts = Object.fromEntries(
    String(signatureHeader)
      .split(';')
      .map((part) => {
        const [key, ...rest] = part.split('=')
        return [key.trim(), rest.join('=')]
      }),
  )
  const ts = parts.ts
  const h1 = parts.h1
  if (!ts || !h1) return false
  const signed = `${ts}:${rawBody}`
  const digest = createHmac('sha256', secret).update(signed).digest('hex')
  try {
    return timingSafeEqual(Buffer.from(digest), Buffer.from(h1))
  } catch {
    return false
  }
}

export async function handlePaddleWebhook(rawBody, signature) {
  if (!env.PADDLE_WEBHOOK_SECRET) {
    throw new AppError('Checkout is not configured yet.', {
      statusCode: 503,
      code: 'BILLING_UNAVAILABLE',
      retryable: true,
    })
  }

  const body = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '')
  if (!verifyPaddleSignature(body, signature, env.PADDLE_WEBHOOK_SECRET)) {
    throw new AppError('Invalid webhook signature.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
    })
  }

  const event = JSON.parse(body || '{}')
  const type = event.event_type || event.type
  const data = event.data || {}

  if (type === 'transaction.completed' || type === 'transaction.paid') {
    await applyFromTransaction(data)
    return
  }

  if (type === 'subscription.created' || type === 'subscription.updated' || type === 'subscription.activated') {
    const userId = customData(data).userId
    const status = data.status
    if (status === 'canceled' || status === 'past_due' || status === 'paused') {
      await clearSubscription(userId)
      return
    }
    await applySubscription({
      userId,
      customerId: data.customer_id,
      subscriptionId: data.id,
      priceId: data.items?.[0]?.price?.id || '',
      plan: customData(data).plan,
      periodEnd: periodEndFromSubscription(data),
    })
    return
  }

  if (type === 'subscription.canceled' || type === 'subscription.past_due') {
    await clearSubscription(customData(data).userId)
  }
}
