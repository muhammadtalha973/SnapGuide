import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { transferOwnerGuides } from './guideRepository.js'
import { getQuotaForUser, transferUsage } from './usageService.js'
import { isAnonymousOwnerId } from '../utils/owner.js'
import { AppError } from '../utils/AppError.js'

const scryptAsync = promisify(scrypt)
const TOKEN_EXPIRES = '30d'

function publicUser(user, quota = {}) {
  return {
    id: String(user.id || user._id),
    name: user.name,
    email: user.email,
    ...quota,
  }
}

async function withQuota(user) {
  const userId = String(user.id || user._id)
  const quota = await getQuotaForUser(userId, user)
  return publicUser(user, quota)
}

async function claimGuestWork(guestOwnerId, userId) {
  if (!isAnonymousOwnerId(guestOwnerId)) return
  await transferOwnerGuides(guestOwnerId, userId)
  await transferUsage(guestOwnerId, userId)
}

async function hashPassword(password) {
  const salt = randomBytes(16)
  const derived = await scryptAsync(password, salt, 64)
  return `${salt.toString('hex')}:${Buffer.from(derived).toString('hex')}`
}

async function verifyPassword(password, stored) {
  const [saltHex, hashHex] = String(stored || '').split(':')
  if (!saltHex || !hashHex) return false
  const salt = Buffer.from(saltHex, 'hex')
  const expected = Buffer.from(hashHex, 'hex')
  const derived = await scryptAsync(password, salt, 64)
  if (expected.length !== derived.length) return false
  return timingSafeEqual(expected, derived)
}

function signToken(userId) {
  if (!env.JWT_SECRET) {
    throw new AppError('Authentication is not configured.', {
      statusCode: 503,
      code: 'AUTH_UNAVAILABLE',
      retryable: true,
    })
  }
  return jwt.sign({ sub: String(userId) }, env.JWT_SECRET, { expiresIn: TOKEN_EXPIRES })
}

export function verifyToken(token) {
  if (!token || !env.JWT_SECRET) return null
  try {
    const payload = jwt.verify(token, env.JWT_SECRET)
    return payload?.sub ? String(payload.sub) : null
  } catch {
    return null
  }
}

export async function signupUser({ name, email, password, guestOwnerId }) {
  const normalized = String(email || '').trim().toLowerCase()
  const existing = await User.findOne({ email: normalized })
  if (existing) {
    throw new AppError('An account with that email already exists.', {
      statusCode: 409,
      code: 'VALIDATION_ERROR',
      retryable: false,
    })
  }

  const user = await User.create({
    name: String(name || '').trim(),
    email: normalized,
    passwordHash: await hashPassword(password),
  })

  const userId = String(user.id)
  await claimGuestWork(guestOwnerId, userId)
  return { user: await withQuota(user), token: signToken(userId) }
}

export async function loginUser({ email, password, guestOwnerId }) {
  const normalized = String(email || '').trim().toLowerCase()
  const user = await User.findOne({ email: normalized })
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new AppError('Incorrect email or password.', {
      statusCode: 401,
      code: 'UNAUTHORIZED',
      retryable: false,
    })
  }
  const userId = String(user.id)
  await claimGuestWork(guestOwnerId, userId)
  return { user: await withQuota(user), token: signToken(userId) }
}

export async function findUserById(id) {
  if (!id) return null
  try {
    return await User.findById(id)
  } catch {
    return null
  }
}

export async function toPublicUser(user) {
  return withQuota(user)
}
