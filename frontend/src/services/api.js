import { getApiBase, resolveApiUrl } from '../utils/apiBase'
import { getStoredOwnerId, storeOwnerId } from '../utils/ownerSession'
import { mapApiGuide } from '../utils/mapApiGuide'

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

function ownerHeaders() {
  const ownerId = getStoredOwnerId()
  return ownerId ? { 'X-Owner-Id': ownerId } : {}
}

export async function generateGuide(imageFile, { signal } = {}) {
  const formData = new FormData()
  formData.append('image', imageFile)

  const response = await fetch(`${getApiBase()}/api/guides/generate`, {
    method: 'POST',
    body: formData,
    headers: ownerHeaders(),
    signal,
  })

  if (!response.ok) {
    throw await parseError(response)
  }

  const payload = await response.json()
  if (payload.ownerId) storeOwnerId(payload.ownerId)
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

export async function downloadGuideExport(guideId, format) {
  const response = await fetch(
    `${getApiBase()}/api/guides/${encodeURIComponent(guideId)}/export?format=${format}`,
    {
      headers: ownerHeaders(),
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
