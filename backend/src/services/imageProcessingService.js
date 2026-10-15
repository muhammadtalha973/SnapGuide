import { fileTypeFromBuffer } from 'file-type'
import sharp from 'sharp'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function fail(code, message, statusCode = 400) {
  throw new AppError(message, { statusCode, code, retryable: false })
}

export async function inspectAndNormalize(buffer, options = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    fail('MISSING_IMAGE', 'Please choose one photo to continue.')
  }

  const maxBytes = options.maxBytes ?? env.MAX_UPLOAD_MB * 1024 * 1024
  const maxPixels = options.maxPixels ?? env.MAX_IMAGE_PIXELS
  const minEdge = options.minEdge ?? 32

  if (buffer.length > maxBytes) {
    fail('FILE_TOO_LARGE', `That photo is larger than ${env.MAX_UPLOAD_MB} MB. Please choose a smaller image.`)
  }

  const detected = await fileTypeFromBuffer(buffer)
  if (!detected || !ALLOWED_IMAGE_MIME_TYPES.includes(detected.mime)) {
    fail('UNSUPPORTED_FILE_TYPE', 'Please upload a JPG, PNG, or WebP image.')
  }

  let metadata
  try {
    metadata = await sharp(buffer, {
      failOn: 'error',
      limitInputPixels: maxPixels,
      sequentialRead: true,
    }).metadata()
  } catch (error) {
    if (/input image exceeds pixel limit|pixel limit/i.test(error.message)) {
      fail('IMAGE_TOO_LARGE', 'That photo has too many pixels. Please upload a smaller image.')
    }
    fail('INVALID_IMAGE', 'The file could not be read as a valid image.')
  }

  if (!metadata.width || !metadata.height) {
    fail('INVALID_IMAGE', 'The file could not be read as a valid image.')
  }

  if (metadata.width < minEdge || metadata.height < minEdge) {
    fail('INVALID_IMAGE', 'That photo is too small to use as an assembly reference.')
  }

  if (metadata.width * metadata.height > maxPixels) {
    fail('IMAGE_TOO_LARGE', 'That photo has too many pixels. Please upload a smaller image.')
  }

  try {
    const pipeline = sharp(buffer, {
      failOn: 'error',
      limitInputPixels: maxPixels,
    }).rotate()

    const encoded =
      detected.mime === 'image/png'
        ? await pipeline.png({ compressionLevel: 8 }).toBuffer({ resolveWithObject: true })
        : detected.mime === 'image/webp'
          ? await pipeline.webp({ quality: 88 }).toBuffer({ resolveWithObject: true })
          : await pipeline.jpeg({ quality: 88, mozjpeg: true }).toBuffer({ resolveWithObject: true })

    return {
      buffer: encoded.data,
      mimeType: detected.mime,
      width: encoded.info.width,
      height: encoded.info.height,
      bytes: encoded.data.length,
      originalBytes: buffer.length,
    }
  } catch {
    fail('INVALID_IMAGE', 'The file could not be read as a valid image.')
  }
}
