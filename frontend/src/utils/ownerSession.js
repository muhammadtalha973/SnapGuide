const OWNER_KEY = 'snapguide.ownerId'
const OWNER_PATTERN = /^[a-zA-Z0-9_-]{16,128}$/

export function getStoredOwnerId() {
  try {
    const value = sessionStorage.getItem(OWNER_KEY) || ''
    return OWNER_PATTERN.test(value) ? value : ''
  } catch {
    return ''
  }
}

export function storeOwnerId(ownerId) {
  if (!OWNER_PATTERN.test(ownerId || '')) return
  try {
    sessionStorage.setItem(OWNER_KEY, ownerId)
  } catch {
    /* ignore quota / private mode */
  }
}
