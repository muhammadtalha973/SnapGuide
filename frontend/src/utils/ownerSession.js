const OWNER_KEY = 'snapguide.ownerId'
const OWNER_PATTERN = /^[a-zA-Z0-9_-]{16,128}$/

function readStore(store) {
  try {
    return store.getItem(OWNER_KEY) || ''
  } catch {
    return ''
  }
}

function writeStore(store, value) {
  try {
    store.setItem(OWNER_KEY, value)
  } catch {
    /* ignore quota / private mode */
  }
}

export function getStoredOwnerId() {
  const value = readStore(localStorage) || readStore(sessionStorage)
  return OWNER_PATTERN.test(value) ? value : ''
}

export function storeOwnerId(ownerId) {
  if (!OWNER_PATTERN.test(ownerId || '')) return
  writeStore(localStorage, ownerId)
  writeStore(sessionStorage, ownerId)
}

export function clearOwnerId() {
  try {
    localStorage.removeItem(OWNER_KEY)
  } catch {
    /* ignore */
  }
  try {
    sessionStorage.removeItem(OWNER_KEY)
  } catch {
    /* ignore */
  }
}
