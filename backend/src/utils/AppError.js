export class AppError extends Error {
  constructor(message, { statusCode = 500, code = 'INTERNAL_ERROR', retryable = false, details } = {}) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.retryable = retryable
    this.details = details
  }
}
