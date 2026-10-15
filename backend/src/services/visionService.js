import sharp from 'sharp'
import { env } from '../config/env.js'
import { getOpenAIClient } from '../config/openai.js'
import { ANALYSIS_SYSTEM_PROMPT, ANALYSIS_USER_TEXT } from '../prompts/analysisPrompt.js'
import { AppError } from '../utils/AppError.js'
import { logger } from '../utils/logger.js'
import { OPENAI_ANALYSIS_JSON_SCHEMA, visionAnalysisSchema } from '../validators/analysisSchema.js'

async function imageDataUrl(image) {
  const resized = await sharp(image.buffer, { failOn: 'error' })
    .rotate()
    .resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
    .toBuffer()

  return `data:${image.mimeType};base64,${resized.toString('base64')}`
}

function isQuotaError(error) {
  const code = error?.code || error?.error?.code
  const message = String(error?.message || '')
  return code === 'insufficient_quota' || /insufficient_quota|exceeded your current quota/i.test(message)
}

function providerFailure(error) {
  const name = error?.name || ''
  const status = error?.status

  if (name === 'AbortError' || error?.code === 'ETIMEDOUT' || name === 'APIConnectionTimeoutError') {
    return new AppError('The vision request timed out. Please try again.', {
      statusCode: 504,
      code: 'REQUEST_TIMEOUT',
      retryable: true,
    })
  }

  if (status === 429 && isQuotaError(error)) {
    return new AppError(
      'OpenAI credit or quota is used up. Add billing at platform.openai.com, then try again.',
      {
        statusCode: 429,
        code: 'AI_PROVIDER_FAILURE',
        retryable: false,
      },
    )
  }

  if (status === 429) {
    return new AppError('The vision service is busy. Please try again shortly.', {
      statusCode: 429,
      code: 'AI_PROVIDER_FAILURE',
      retryable: true,
    })
  }

  if (status === 401) {
    return new AppError('The OpenAI API key is invalid. Check OPENAI_API_KEY in backend/.env.', {
      statusCode: 502,
      code: 'AI_PROVIDER_FAILURE',
      retryable: false,
    })
  }

  return new AppError('The vision service is unavailable. Please try again.', {
    statusCode: 502,
    code: 'AI_PROVIDER_FAILURE',
    retryable: true,
  })
}

export async function completeWithOpenAI(image) {
  if (env.NODE_ENV === 'test') {
    throw new AppError('Vision calls are disabled in automated tests.', {
      statusCode: 502,
      code: 'AI_PROVIDER_FAILURE',
      retryable: true,
    })
  }

  const openai = getOpenAIClient()
  const imageUrl = await imageDataUrl(image)

  let completion
  try {
    completion = await openai.chat.completions.create({
      model: env.VISION_MODEL,
      temperature: 0,
      max_tokens: 2500,
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'assembly_photo_analysis',
          strict: true,
          schema: OPENAI_ANALYSIS_JSON_SCHEMA,
        },
      },
      messages: [
        { role: 'system', content: ANALYSIS_SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: ANALYSIS_USER_TEXT },
            { type: 'image_url', image_url: { url: imageUrl, detail: 'auto' } },
          ],
        },
      ],
    })
  } catch (error) {
    logger.warn(
      { err: { name: error.name, status: error.status, code: error.code, message: error.message } },
      'Vision provider request failed',
    )
    throw providerFailure(error)
  }

  const content = completion.choices?.[0]?.message?.content
  if (!content) {
    throw new AppError('The vision service returned an empty analysis.', {
      statusCode: 502,
      code: 'INVALID_AI_RESPONSE',
      retryable: true,
    })
  }

  try {
    return JSON.parse(content)
  } catch {
    throw new AppError('The vision service returned invalid data.', {
      statusCode: 502,
      code: 'INVALID_AI_RESPONSE',
      retryable: true,
    })
  }
}

export const visionTransport = {
  complete: completeWithOpenAI,
}

export async function analyzeImage(image) {
  const raw = await visionTransport.complete(image)

  const parsed = visionAnalysisSchema.safeParse(raw)
  if (!parsed.success) {
    throw new AppError('The vision service returned invalid data.', {
      statusCode: 502,
      code: 'INVALID_AI_RESPONSE',
      retryable: true,
    })
  }

  return parsed.data
}
