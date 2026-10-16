import { z } from 'zod'
import { loginUser, signupUser, toPublicUser } from '../services/authService.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { readOwnerId } from '../utils/owner.js'

const signupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
})

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
})

export const signup = asyncHandler(async (req, res) => {
  const parsed = signupSchema.safeParse(req.body)
  if (!parsed.success) {
    throw new AppError('Check your name, email, and password.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
    })
  }
  const result = await signupUser({ ...parsed.data, guestOwnerId: readOwnerId(req) })
  res.status(201).json({ success: true, ...result })
})

export const login = asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    throw new AppError('Check your email and password.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
    })
  }
  const result = await loginUser({ ...parsed.data, guestOwnerId: readOwnerId(req) })
  res.status(200).json({ success: true, ...result })
})

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: await toPublicUser(req.user),
  })
})
