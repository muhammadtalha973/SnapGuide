import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import pinoHttp from 'pino-http'
import { env } from './config/env.js'
import { generateGuide } from './controllers/guideController.js'
import { healthRouter } from './routes/healthRoutes.js'
import { guideRouter } from './routes/guideRoutes.js'
import { authRouter } from './routes/authRoutes.js'
import { billingRouter } from './routes/billingRoutes.js'
import { paddleWebhook } from './controllers/billingController.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { optionalAuth, requireAuth } from './middleware/auth.js'
import { generateRateLimit } from './middleware/rateLimit.js'
import { requestId } from './middleware/requestId.js'
import { acceptGuideImage, validateGuideImage } from './middleware/validateUpload.js'
import { logger } from './utils/logger.js'

export const app = express()

app.disable('x-powered-by')
app.set('trust proxy', 1)

app.use(requestId)
app.use(
  pinoHttp({
    logger,
    genReqId: (req) => req.id,
    customProps: (req) => ({ requestId: req.id }),
    autoLogging: env.NODE_ENV !== 'test',
  }),
)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)
const allowedOrigins = new Set([
  env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175',
  'https://getsnapguide.com',
  'https://www.getsnapguide.com',
  'https://snapguide.pages.dev',
])

function isAllowedOrigin(origin) {
  if (!origin || allowedOrigins.has(origin)) return true
  try {
    const host = new URL(origin).hostname
    return (
      host === 'getsnapguide.com' ||
      host === 'www.getsnapguide.com' ||
      host === 'snapguide.pages.dev' ||
      host.endsWith('.snapguide.pages.dev') ||
      host.endsWith('.ngrok-free.app') ||
      host.endsWith('.ngrok.app') ||
      host.endsWith('.ngrok-free.dev') ||
      host.endsWith('.ngrok.io') ||
      host.endsWith('.trycloudflare.com')
    )
  } catch {
    return false
  }
}

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        callback(null, true)
        return
      }
      callback(null, false)
    },
    credentials: true,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Owner-Id'],
  }),
)
app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), paddleWebhook)
app.use(express.json({ limit: '32kb' }))
app.use(express.urlencoded({ extended: false, limit: '32kb' }))

app.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'snapguide-api',
    docs: '/api/health',
  })
})

app.use('/api/health', healthRouter)
app.use('/api/auth', authRouter)
app.use('/api/billing', billingRouter)
app.post(
  '/api/guides/generate',
  requireAuth,
  generateRateLimit,
  acceptGuideImage,
  validateGuideImage,
  generateGuide,
)
app.use('/api/guides', optionalAuth, guideRouter)

app.use(notFoundHandler)
app.use(errorHandler)
