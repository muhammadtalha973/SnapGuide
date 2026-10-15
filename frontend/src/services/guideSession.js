const GUIDE_KEY = 'snapguide.lastGuide'

export function saveGeneratedGuide(guide) {
  try {
    sessionStorage.setItem(GUIDE_KEY, JSON.stringify(guide))
  } catch {
    /* ignore quota / private mode */
  }
}

export function loadGeneratedGuide() {
  try {
    const raw = sessionStorage.getItem(GUIDE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function clearGeneratedGuide() {
  try {
    sessionStorage.removeItem(GUIDE_KEY)
  } catch {
    /* ignore */
  }
}
