import { initializePaddle } from '@paddle/paddle-js'
import { confirmCheckout, fetchBillingConfig } from './api.js'

let paddlePromise
let pending

async function getPaddle() {
  if (!paddlePromise) {
    paddlePromise = fetchBillingConfig().then(async (config) => {
      if (!config.clientToken) {
        throw new Error(
          'Add PADDLE_CLIENT_TOKEN (Developer tools → Authentication → client-side token) to backend/.env and restart the API.',
        )
      }
      const paddle = await initializePaddle({
        token: String(config.clientToken).trim(),
        environment: config.environment === 'production' ? 'production' : 'sandbox',
        pwCustomer: {},
        checkout: {
          settings: {
            displayMode: 'overlay',
            variant: 'one-page',
            theme: 'light',
          },
        },
        eventCallback(event) {
          handlePaddleEvent(event)
        },
      })
      if (!paddle) throw new Error('Paddle checkout could not be loaded.')
      return { paddle, config }
    })
  }
  return paddlePromise
}

async function waitForPaid(transactionId) {
  let lastError
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      return await confirmCheckout(transactionId)
    } catch (error) {
      lastError = error
      if (error.status !== 409 && error.code !== 'BILLING_INCOMPLETE') throw error
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)))
    }
  }
  throw lastError || new Error('Payment is not complete yet.')
}

function handlePaddleEvent(event) {
  if (!pending) return
  const name = event?.name || event?.type
  const { resolve, reject } = pending
  if (name === 'checkout.error') {
    pending = null
    const detail =
      event?.data?.error?.detail ||
      event?.error?.detail ||
      event?.detail ||
      event?.data?.detail ||
      'Paddle checkout failed to open (403). Use https://getsnapguide.com after the domain is approved in Paddle.'
    reject(new Error(detail))
    return
  }
  if (name === 'checkout.completed') {
    pending = null
    const transactionId = event?.data?.transaction_id || event?.data?.id
    if (!transactionId) {
      reject(new Error('Paddle did not return a transaction id.'))
      return
    }
    waitForPaid(transactionId).then(resolve).catch(reject)
    return
  }
  if (name === 'checkout.closed') {
    pending = null
    reject(new Error('Checkout was closed before payment finished.'))
  }
}

export async function openPaddleCheckout({ plan, email, userId } = {}) {
  const host = window.location.hostname
  if (host === 'localhost' || host === '127.0.0.1') {
    throw new Error(
      'Paddle checkout cannot run on localhost. Open https://getsnapguide.com/pricing after DNS and Paddle website approval are set.',
    )
  }
  const [{ paddle }, config] = await Promise.all([getPaddle(), fetchBillingConfig()])
  const priceId = plan === 'premium' ? config.prices?.premium : config.prices?.standard
  if (!priceId) {
    throw new Error('Restart the API so it reloads PADDLE_PRICE_STANDARD / PADDLE_PRICE_PREMIUM from backend/.env.')
  }
  return new Promise((resolve, reject) => {
    pending = { resolve, reject }
    const checkout = {
      items: [{ priceId, quantity: 1 }],
      customData: { userId: String(userId || ''), plan: String(plan || 'standard') },
      settings: {
        displayMode: 'overlay',
        variant: 'one-page',
        theme: 'light',
      },
    }
    if (email && email.includes('@')) checkout.customer = { email }
    paddle.Checkout.open(checkout)
  })
}
