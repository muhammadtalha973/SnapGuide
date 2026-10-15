import { randomBytes } from 'node:crypto'

const OWNER_PATTERN = /^[a-zA-Z0-9_-]{16,128}$/

export function createOwnerId() {
  return `anon_${randomBytes(24).toString('base64url')}`
}

export function ownerIdFromRequest(req) {
  const header = req.get('x-owner-id')
  if (header && OWNER_PATTERN.test(header)) return header
  return createOwnerId()
}

export function readOwnerId(req) {
  const header = req.get('x-owner-id')
  if (header && OWNER_PATTERN.test(header)) return header
  return ''
}
