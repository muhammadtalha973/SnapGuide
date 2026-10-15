import OpenAI from 'openai'
import { env } from './env.js'
import { AppError } from '../utils/AppError.js'

let client

export function getOpenAIClient() {
  if (!env.OPENAI_API_KEY) {
    throw new AppError('The AI service is not configured.', {
      statusCode: 503,
      code: 'AI_PROVIDER_FAILURE',
      retryable: false,
    })
  }

  if (!client) {
    client = new OpenAI({
      apiKey: env.OPENAI_API_KEY,
      timeout: Math.max(env.VISION_TIMEOUT_MS, env.IMAGE_TIMEOUT_MS),
      maxRetries: 1,
    })
  }

  return client
}
