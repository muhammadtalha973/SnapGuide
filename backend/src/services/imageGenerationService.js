import { toFile } from 'openai'
import sharp from 'sharp'
import { env } from '../config/env.js'
import { getOpenAIClient } from '../config/openai.js'
import { buildIllustrationPrompt } from '../prompts/illustrationPrompt.js'
import { AppError } from '../utils/AppError.js'
import { logger } from '../utils/logger.js'

function generationFailure(error) {
  const name = error?.name || ''
  const status = error?.status

  if (name === 'AbortError' || error?.code === 'ETIMEDOUT' || name === 'APIConnectionTimeoutError') {
    return new AppError('Image generation timed out. Please try again.', {
      statusCode: 504,
      code: 'REQUEST_TIMEOUT',
      retryable: true,
    })
  }

  if (status === 429) {
    return new AppError('The image service is busy. Please try again shortly.', {
      statusCode: 429,
      code: 'IMAGE_GENERATION_FAILURE',
      retryable: true,
    })
  }

  return new AppError('Step illustrations could not be generated. Please try again.', {
    statusCode: 502,
    code: 'IMAGE_GENERATION_FAILURE',
    retryable: true,
  })
}

async function toPngFile(buffer, name) {
  const png = await sharp(buffer, { failOn: 'error' }).rotate().png().toBuffer()
  return toFile(png, name, { type: 'image/png' })
}

export async function editWithOpenAI({ images, prompt }) {
  if (env.NODE_ENV === 'test') {
    throw new AppError('Image generation is disabled in automated tests.', {
      statusCode: 502,
      code: 'IMAGE_GENERATION_FAILURE',
      retryable: true,
    })
  }

  const openai = getOpenAIClient()
  const files = []

  for (const [index, image] of images.entries()) {
    files.push(await toPngFile(image.buffer, `reference-${index + 1}.png`))
  }

  let result
  try {
    result = await openai.images.edit({
      model: env.IMAGE_GENERATION_MODEL,
      image: files.length === 1 ? files[0] : files,
      prompt,
      size: '1024x1024',
      quality: env.IMAGE_QUALITY,
      output_format: 'png',
    })
  } catch (error) {
    logger.warn({ err: { name: error.name, status: error.status } }, 'Image generation request failed')
    throw generationFailure(error)
  }

  const encoded = result.data?.[0]?.b64_json
  if (!encoded) {
    throw new AppError('The image service returned an empty illustration.', {
      statusCode: 502,
      code: 'IMAGE_GENERATION_FAILURE',
      retryable: true,
    })
  }

  const buffer = Buffer.from(encoded, 'base64')
  try {
    const metadata = await sharp(buffer, { failOn: 'error', limitInputPixels: env.MAX_IMAGE_PIXELS }).metadata()
    if (metadata.format !== 'png' && metadata.format !== 'jpeg' && metadata.format !== 'webp') {
      throw new Error('unexpected format')
    }
  } catch {
    throw new AppError('The image service returned an unreadable illustration.', {
      statusCode: 502,
      code: 'IMAGE_GENERATION_FAILURE',
      retryable: true,
    })
  }

  return sharp(buffer).png().toBuffer()
}

export const imageTransport = {
  edit: editWithOpenAI,
}

export async function generateStepIllustrations({
  partsImage,
  assembledImage,
  referenceImage,
  analysis,
  steps,
}) {
  const parts = partsImage || referenceImage
  const assembled = assembledImage || parts
  const selected = steps.slice(0, env.MAX_GUIDE_STEPS)
  const illustrations = []
  let previous

  for (const step of selected) {
    const prompt = buildIllustrationPrompt({
      objectName: analysis.objectName,
      step,
      totalSteps: selected.length,
      components: analysis.visibleComponents,
    })

    const images = [parts, assembled]
    if (previous) images.push(previous)

    const buffer = await imageTransport.edit({ images, prompt })
    const normalized = await sharp(buffer)
      .resize(1024, 1024, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .png()
      .toBuffer()

    const item = { number: step.number, buffer: normalized, mimeType: 'image/png' }
    illustrations.push(item)
    previous = item
  }

  if (!illustrations.length) {
    throw new AppError('Step illustrations could not be generated. Please try again.', {
      statusCode: 502,
      code: 'IMAGE_GENERATION_FAILURE',
      retryable: true,
    })
  }

  return illustrations
}
