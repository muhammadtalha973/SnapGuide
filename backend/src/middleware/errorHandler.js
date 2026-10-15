import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'
import { logger } from '../utils/logger.js'

function mapError(err) {
  if (err instanceof AppError) {
    return {
      statusCode: err.statusCode,
      code: err.code,
      retryable: err.retryable,
      message: err.message,
    }
  }

  if (err?.name === 'ZodError') {
    return {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
      message: err.message,
    }
  }

  if (err?.name === 'ValidationError') {
    return {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
      message: 'The submitted data is invalid.',
    }
  }

  if (err?.name === 'CastError') {
    return {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
      message: 'Invalid identifier.',
    }
  }

  if (err?.name === 'MulterError') {
    return {
      statusCode: 400,
      code: 'INVALID_IMAGE',
      retryable: false,
      message: 'The upload could not be processed.',
    }
  }

  if (err?.name === 'MongoServerSelectionError' || err?.name === 'MongooseServerSelectionError') {
    return {
      statusCode: 503,
      code: 'DATABASE_UNAVAILABLE',
      retryable: true,
      message: 'Database unavailable. Please try again.',
    }
  }

  return {
    statusCode: statusFromZod(err),
    code: 'INTERNAL_ERROR',
    retryable: true,
    message: 'Something went wrong. Please try again.',
  }
}

function statusFromZod(error) {
  return error?.name === 'ZodError' ? 400 : 500
}

export function notFoundHandler(req, res, next) {
  next(
    new AppError(`No route matches ${req.method} ${req.originalUrl}`, {
      statusCode: 404,
      code: 'NOT_FOUND',
      retryable: false,
    }),
  )
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err)
    return
  }

  const mapped = mapError(err)
  const statusCode = mapped.statusCode
  const code = mapped.code
  const retryable = mapped.retryable
  const publicMessage = mapped.message

  const logPayload = {
    err: env.NODE_ENV === 'production' ? { message: err.message, name: err.name } : err,
    requestId: req.id,
    method: req.method,
    url: req.originalUrl,
    code,
    statusCode,
  }

  if (statusCode >= 500) {
    logger.error(logPayload, publicMessage)
  } else {
    logger.warn(logPayload, publicMessage)
  }

  const payload = {
    success: false,
    error: {
      code,
      message: publicMessage,
      retryable,
      requestId: req.id,
    },
  }

  if (err instanceof AppError && Array.isArray(err.details?.missingInformation) && err.details.missingInformation.length) {
    payload.error.missingInformation = err.details.missingInformation
  }

  res.status(statusCode).json(payload)
}
