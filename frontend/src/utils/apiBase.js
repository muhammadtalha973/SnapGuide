export function getApiBase() {
  const value = import.meta.env.VITE_API_BASE_URL || ''
  return value.endsWith('/') ? value.slice(0, -1) : value
}

export function resolveApiUrl(path) {
  if (!path) return ''
  if (/^(https?:|data:)/i.test(path)) return path
  return `${getApiBase()}${path.startsWith('/') ? path : `/${path}`}`
}
