import multer from 'multer'
import { env } from '../config/env.js'
import { inspectAndNormalize } from '../services/imageProcessingService.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 2,
    fileSize: env.MAX_UPLOAD_MB * 1024 * 1024,
    fields: 8,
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
      return new AppError(
        'Upload two photos: unassembled parts (partsImage) and the assembled object (assembledImage).',
        {
          statusCode: 400,
          code: 'MISSING_IMAGE',
          retryable: false,
        },
      )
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
  upload.fields([
    { name: 'partsImage', maxCount: 1 },
    { name: 'assembledImage', maxCount: 1 },
  ])(req, res, (error) => {
    next(error ? mapMulterError(error) : undefined)
  })
}

export const validateGuideImage = asyncHandler(async (req, res, next) => {
  const partsFile = req.files?.partsImage?.[0]
  const assembledFile = req.files?.assembledImage?.[0]

  if (!partsFile?.buffer || !assembledFile?.buffer) {
    throw new AppError(
      'Please upload two photos: the unassembled parts, then the assembled object.',
      {
        statusCode: 400,
        code: 'MISSING_IMAGE',
        retryable: false,
      },
    )
  }

  req.validatedPartsImage = await inspectAndNormalize(partsFile.buffer)
  req.validatedAssembledImage = await inspectAndNormalize(assembledFile.buffer)
  req.validatedImage = req.validatedPartsImage
  partsFile.buffer = req.validatedPartsImage.buffer
  assembledFile.buffer = req.validatedAssembledImage.buffer
  next()
})
