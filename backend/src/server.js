import dns from 'dns'
dns.setServers(['1.1.1.1', '8.8.8.8'])
import { connectDb, disconnectDb } from './config/db.js'
import { env } from './config/env.js'
import { app } from './app.js'
import { cleanupExpiredGuides } from './services/cleanupService.js'
import { logger } from './utils/logger.js'

let server
let cleanupTimer

async function start() {
  if (env.NODE_ENV === 'production' && !env.FILE_SIGNING_SECRET) {
    throw new Error('FILE_SIGNING_SECRET is required in production')
  }

  await connectDb()
  server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'SnapGuide API listening')
  })
  cleanupTimer = setInterval(() => {
    cleanupExpiredGuides()
      .then((result) => {
        if (result.deleted) logger.info(result, 'Expired guides cleaned up')
      })
      .catch((error) => logger.warn({ err: { name: error.name, message: error.message } }, 'Cleanup failed'))
  }, 60 * 60 * 1000)
  cleanupTimer.unref?.()
}

async function shutdown(signal) {
  logger.info({ signal }, 'Shutting down SnapGuide API')
  if (cleanupTimer) clearInterval(cleanupTimer)
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  }
  await disconnectDb()
  process.exit(0)
}

start().catch((error) => {
  logger.error({ err: { name: error.name, message: error.message, code: error.code } }, 'Failed to start SnapGuide API')
  process.exit(1)
})

process.on('SIGINT', () => {
  shutdown('SIGINT').catch((error) => {
    logger.error({ err: error }, 'Error during shutdown')
    process.exit(1)
  })
})

process.on('SIGTERM', () => {
  shutdown('SIGTERM').catch((error) => {
    logger.error({ err: error }, 'Error during shutdown')
    process.exit(1)
  })
})

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection')
})
