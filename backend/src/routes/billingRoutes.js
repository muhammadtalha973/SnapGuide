import { Router } from 'express'
import { billingConfig, confirmCheckout, createCheckout } from '../controllers/billingController.js'
import { requireAuth } from '../middleware/auth.js'

export const billingRouter = Router()

billingRouter.get('/config', requireAuth, billingConfig)
billingRouter.post('/checkout', requireAuth, createCheckout)
billingRouter.post('/confirm', requireAuth, confirmCheckout)
