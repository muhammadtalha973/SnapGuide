import multer from 'multer'
import { env } from '../config/env.js'
import { inspectAndNormalize } from '../services/imageProcessingService.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 1,
    fileSize: env.MAX_UPLOAD_MB * 1024 * 1024,
    fields: 4,
    fieldNameSize: 64,
    fieldSize: 1024,
  },
})

function mapMulterError(error) {
  if (error instanceof AppError) return error

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return new AppError(`That photo is larger than ${env.MAX_UPLOAD_MB} MB. Please choose a smaller image.`, {
        statusCode: 400,
        code: 'FILE_TOO_LARGE',
        retryable: false,
      })
    }

    if (error.code === 'LIMIT_UNEXPECTED_FILE' || error.code === 'LIMIT_FILE_COUNT') {
      return new AppError('Upload exactly one image using the image field.', {
        statusCode: 400,
        code: 'MISSING_IMAGE',
        retryable: false,
      })
    }

    return new AppError('The upload could not be processed.', {
      statusCode: 400,
      code: 'INVALID_IMAGE',
      retryable: false,
    })
  }

  return error
}

export function acceptGuideImage(req, res, next) {
  upload.single('image')(req, res, (error) => {
    next(error ? mapMulterError(error) : undefined)
  })
}

export const validateGuideImage = asyncHandler(async (req, res, next) => {
  if (!req.file?.buffer) {
    throw new AppError('Please choose one photo to continue.', {
      statusCode: 400,
      code: 'MISSING_IMAGE',
      retryable: false,
    })
  }

  req.validatedImage = await inspectAndNormalize(req.file.buffer)
  req.file.buffer = req.validatedImage.buffer
  next()
})
