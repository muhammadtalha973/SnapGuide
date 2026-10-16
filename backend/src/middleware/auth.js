import { findUserById, verifyToken } from '../services/authService.js'
import { AppError } from '../utils/AppError.js'

function readBearer(req) {
  const header = req.get('authorization') || ''
  const match = /^Bearer\s+(.+)$/i.exec(header)
  return match ? match[1].trim() : ''
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = readBearer(req)
    const userId = verifyToken(token)
    if (userId) {
      const user = await findUserById(userId)
      if (user) req.user = user
    }
    next()
  } catch (error) {
    next(error)
  }
}

export async function requireAuth(req, _res, next) {
  try {
    const token = readBearer(req)
    const userId = verifyToken(token)
    if (!userId) {
      throw new AppError('Log in to continue.', {
        statusCode: 401,
        code: 'UNAUTHORIZED',
        retryable: false,
      })
    }
    const user = await findUserById(userId)
    req.user = user || { id: userId }
    next()
  } catch (error) {
    next(error)
  }
}
