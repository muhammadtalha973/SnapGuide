const USED_KEY = 'snapguide.guidesUsed'

function readFlag() {
  try {
    return window.localStorage.getItem(USED_KEY) === '1'
  } catch {
    return false
  }
}

function writeFlag(used) {
  try {
    if (used) window.localStorage.setItem(USED_KEY, '1')
    else window.localStorage.removeItem(USED_KEY)
  } catch {
    /* ignore quota / private mode */
  }
}

export function saveQuota(payload = {}) {
  const used = Number(payload.guidesUsed)
  const remaining = Number(payload.remainingGenerations)
  if (Number.isFinite(remaining)) {
    writeFlag(remaining <= 0)
    return
  }
  if (Number.isFinite(used)) writeFlag(used >= 1)
}

export function hasUsedGuide() {
  return readFlag()
}

export function canExportPdf({ user } = {}) {
  return user?.plan === 'standard' || user?.plan === 'premium'
}

export function canGenerate({ user } = {}) {
  if (user && typeof user.remainingGenerations === 'number') {
    return user.remainingGenerations > 0
  }
  return !hasUsedGuide()
}
