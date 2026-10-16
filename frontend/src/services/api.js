import { getApiBase, resolveApiUrl } from '../utils/apiBase'
import { getAuthToken } from '../utils/authSession'
import { getStoredOwnerId, storeOwnerId } from '../utils/ownerSession'
import { mapApiGuide } from '../utils/mapApiGuide'
import { saveQuota } from '../utils/guideQuota'

export class ApiError extends Error {
  constructor(message, { code = 'INTERNAL_ERROR', retryable = true, status = 500 } = {}) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.retryable = retryable
    this.status = status
  }
}

async function parseError(response) {
  let body = {}
  try {
    body = await response.json()
  } catch {
    body = {}
  }
  const error = body.error || {}
  return new ApiError(error.message || 'Something went wrong. Please try again.', {
    code: error.code || 'INTERNAL_ERROR',
    retryable: Boolean(error.retryable),
    status: response.status,
  })
}

function requestHeaders(extra = {}) {
  const headers = { ...extra }
  const ownerId = getStoredOwnerId()
  if (ownerId) headers['X-Owner-Id'] = ownerId
  const token = getAuthToken()
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

export async function generateGuide(partsFile, assembledFile, { signal } = {}) {
  const formData = new FormData()
  formData.append('partsImage', partsFile)
  formData.append('assembledImage', assembledFile)

  const response = await fetch(`${getApiBase()}/api/guides/generate`, {
    method: 'POST',
    body: formData,
    headers: requestHeaders(),
    signal,
  })

  if (!response.ok) {
    throw await parseError(response)
  }

  const payload = await response.json()
  if (payload.ownerId) storeOwnerId(payload.ownerId)
  saveQuota(payload)
  const guide = mapApiGuide(payload, resolveApiUrl)
  if (!guide) {
    throw new ApiError('The server returned an incomplete guide.', {
      code: 'INVALID_AI_RESPONSE',
      retryable: true,
      status: 502,
    })
  }
  return guide
}

export async function listGuides() {
  const response = await fetch(`${getApiBase()}/api/guides`, {
    headers: requestHeaders(),
  })

  if (!response.ok) {
    throw await parseError(response)
  }

  const payload = await response.json()
  saveQuota(payload)
  return (payload.guides || []).map((item) => ({
    id: item.guideId,
    objectName: item.objectName || 'Assembly',
    status: item.status,
    stepCount: item.stepCount || 0,
    createdAt: item.createdAt,
    expiresAt: item.expiresAt,
    thumbnailUrl: resolveApiUrl(item.thumbnailUrl || ''),
  }))
}

export async function fetchGuide(guideId) {
  const response = await fetch(`${getApiBase()}/api/guides/${encodeURIComponent(guideId)}`, {
    headers: requestHeaders(),
  })

  if (!response.ok) {
    throw await parseError(response)
  }

  const payload = await response.json()
  const guide = mapApiGuide(payload, resolveApiUrl)
  if (!guide) {
    throw new ApiError('The server returned an incomplete guide.', {
      code: 'INVALID_AI_RESPONSE',
      retryable: true,
      status: 502,
    })
  }
  return guide
}

export async function deleteGuide(guideId) {
  const response = await fetch(`${getApiBase()}/api/guides/${encodeURIComponent(guideId)}`, {
    method: 'DELETE',
    headers: requestHeaders(),
  })

  if (!response.ok) {
    throw await parseError(response)
  }

  return response.json()
}

export async function downloadGuideExport(guideId, format) {
  const response = await fetch(
    `${getApiBase()}/api/guides/${encodeURIComponent(guideId)}/export?format=${format}`,
    {
      headers: requestHeaders(),
    },
  )

  if (!response.ok) {
    throw await parseError(response)
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `snapguide-${guideId}.${format}`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export async function signupAccount({ name, email, password }) {
  const response = await fetch(`${getApiBase()}/api/auth/signup`, {
    method: 'POST',
    headers: requestHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ name, email, password }),
  })
  if (!response.ok) throw await parseError(response)
  return response.json()
}

export async function loginAccount({ email, password }) {
  const response = await fetch(`${getApiBase()}/api/auth/login`, {
    method: 'POST',
    headers: requestHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ email, password }),
  })
  if (!response.ok) throw await parseError(response)
  return response.json()
}

export async function fetchCurrentUser() {
  const token = getAuthToken()
  if (!token) return null
  const response = await fetch(`${getApiBase()}/api/auth/me`, {
    headers: requestHeaders(),
  })
  if (response.status === 401) return null
  if (!response.ok) throw await parseError(response)
  const payload = await response.json()
  return payload.user || null
}

export async function fetchBillingConfig() {
  const response = await fetch(`${getApiBase()}/api/billing/config`, {
    headers: requestHeaders(),
  })
  if (!response.ok) throw await parseError(response)
  const payload = await response.json()
  return payload.paddle || {}
}

export async function startCheckout(plan) {
  const response = await fetch(`${getApiBase()}/api/billing/checkout`, {
    method: 'POST',
    headers: requestHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ plan }),
  })
  if (!response.ok) throw await parseError(response)
  const payload = await response.json()
  if (!payload.transactionId) {
    throw new ApiError('Checkout could not be started.', {
      code: 'BILLING_UNAVAILABLE',
      retryable: true,
      status: 502,
    })
  }
  return payload
}

export async function confirmCheckout(sessionId) {
  const response = await fetch(`${getApiBase()}/api/billing/confirm`, {
    method: 'POST',
    headers: requestHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ sessionId }),
  })
  if (!response.ok) throw await parseError(response)
  const payload = await response.json()
  return payload.user || null
}
