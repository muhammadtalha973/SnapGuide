import { randomBytes } from 'node:crypto'

const OWNER_PATTERN = /^[a-zA-Z0-9_-]{16,128}$/

export function createOwnerId() {
  return `anon_${randomBytes(24).toString('base64url')}`
}

function userOwnerId(req) {
  if (!req.user) return ''
  return String(req.user.id || req.user._id || '')
}

export function ownerIdFromRequest(req) {
  const fromUser = userOwnerId(req)
  if (fromUser) return fromUser
  const header = req.get('x-owner-id')
  if (header && OWNER_PATTERN.test(header)) return header
  return createOwnerId()
}

export function isAnonymousOwnerId(value) {
  return typeof value === 'string' && value.startsWith('anon_') && OWNER_PATTERN.test(value)
}

export function readOwnerId(req) {
  const fromUser = userOwnerId(req)
  if (fromUser) return fromUser
  const header = req.get('x-owner-id')
  if (header && OWNER_PATTERN.test(header)) return header
  return ''
}
