import mongoose from 'mongoose'
import { env } from './env.js'
import { AppError } from '../utils/AppError.js'
import { logger } from '../utils/logger.js'
import { Guide } from '../models/Guide.js'
import { GenerationUsage } from '../models/GenerationUsage.js'
import { User } from '../models/User.js'

mongoose.set('strictQuery', true)
mongoose.set('autoIndex', false)

export function isDbConnected() {
  return mongoose.connection.readyState === 1
}

async function replaceNonTtlExpiresAtIndex() {
  try {
    const indexes = await Guide.collection.indexes()
    const existing = indexes.find((index) => index.name === 'expiresAt_1')
    if (!existing || existing.expireAfterSeconds != null) return

    await Guide.collection.dropIndex('expiresAt_1')
    logger.warn('Dropped non-TTL expiresAt_1 index so the guide TTL index can be created')
  } catch (error) {
    if (error?.code === 26 || error?.codeName === 'NamespaceNotFound') return
    throw error
  }
}

export async function connectDb(uri = env.MONGODB_URI) {
  if (!uri) {
    throw new AppError('Database configuration is missing.', {
      statusCode: 503,
      code: 'DATABASE_UNAVAILABLE',
      retryable: false,
    })
  }

  if (isDbConnected()) {
    return mongoose.connection
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 10,
    })
    await replaceNonTtlExpiresAtIndex()
    await Promise.all([Guide.syncIndexes(), GenerationUsage.syncIndexes(), User.syncIndexes()])
    logger.info(
      {
        host: mongoose.connection.host,
        name: mongoose.connection.name,
      },
      'MongoDB connected',
    )
    return mongoose.connection
  } catch (error) {
    logger.error({ err: { name: error.name, message: error.message } }, 'MongoDB connection failed')
    throw new AppError('Database unavailable. Please try again.', {
      statusCode: 503,
      code: 'DATABASE_UNAVAILABLE',
      retryable: true,
    })
  }
}

export async function disconnectDb() {
  if (mongoose.connection.readyState === 0) return
  await mongoose.disconnect()
  logger.info('MongoDB disconnected')
}
