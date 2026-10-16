export const GUIDE_STATUSES = [
  'queued',
  'analyzing',
  'generating_illustrations',
  'composing',
  'completed',
  'needs_more_information',
  'failed',
]

export const GUIDE_MIME_TYPES = ['image/png', 'application/pdf']

export const GUIDE_GENERATION_LIMIT = 1

export const PLAN_GUIDE_LIMITS = {
  free: 1,
  standard: 8,
  premium: 20,
}

export const PLAN_PRICES_CENTS = {
  standard: 1900,
  premium: 3900,
}
