export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']
export const MAX_SIZE_BYTES = 8 * 1024 * 1024
export const MAX_SIZE_LABEL = '8 MB'

export function isAcceptedImage(file) {
  if (!file) return false
  if (ACCEPTED_TYPES.includes(file.type)) return true
  return ACCEPTED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext))
}

export function validateImage(file) {
  if (!file) {
    return { ok: false, error: 'Please choose one photo to continue.' }
  }

  if (!isAcceptedImage(file)) {
    return {
      ok: false,
      error: 'Please upload a JPG, PNG, or WebP image.',
    }
  }

  if (file.size > MAX_SIZE_BYTES) {
    return {
      ok: false,
      error: `That photo is larger than ${MAX_SIZE_LABEL}. Please choose a smaller image.`,
    }
  }

  return { ok: true, error: '' }
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
