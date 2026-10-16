import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { env } from '../../src/config/env.js'

export function authHeader(userId = new mongoose.Types.ObjectId().toString()) {
  const token = jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: '1h' })
  return { Authorization: `Bearer ${token}` }
}
