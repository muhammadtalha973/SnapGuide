import mongoose from 'mongoose'
import { AppError } from '../../utils/AppError.js'

const { GridFSBucket } = mongoose.mongo

const KEY_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,240}$/
const BUCKET_NAME = 'guide_files'

function storageError(message) {
  return new AppError(message, {
    statusCode: 502,
    code: 'STORAGE_FAILURE',
    retryable: true,
  })
}

function assertKey(key) {
  if (typeof key !== 'string' || !KEY_PATTERN.test(key) || key.includes('..')) {
    throw new AppError('Invalid storage key.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
    })
  }
}

function bucket() {
  const db = mongoose.connection?.db
  if (mongoose.connection.readyState !== 1 || !db) {
    throw new AppError('Object storage is not configured.', {
      statusCode: 503,
      code: 'STORAGE_FAILURE',
      retryable: true,
    })
  }
  return new GridFSBucket(db, { bucketName: BUCKET_NAME })
}

async function streamToBuffer(stream) {
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

export function createGridFsStorage() {
  return {
    kind: 'gridfs',
    async put({ key, body, contentType }) {
      assertKey(key)
      const grid = bucket()
      try {
        const existing = await grid.find({ filename: key }).toArray()
        await Promise.all(existing.map((file) => grid.delete(file._id)))
        await new Promise((resolve, reject) => {
          const upload = grid.openUploadStream(key, {
            contentType: contentType || 'application/octet-stream',
            metadata: { key },
          })
          upload.on('finish', resolve)
          upload.on('error', reject)
          upload.end(body)
        })
        return { key, contentType }
      } catch (error) {
        if (error instanceof AppError) throw error
        throw storageError('The file could not be stored.')
      }
    },
    async get(key) {
      assertKey(key)
      const grid = bucket()
      try {
        const existing = await grid.find({ filename: key }).limit(1).toArray()
        if (!existing.length) {
          throw new AppError('The requested file was not found.', {
            statusCode: 404,
            code: 'NOT_FOUND',
            retryable: false,
          })
        }
        return await streamToBuffer(grid.openDownloadStreamByName(key))
      } catch (error) {
        if (error instanceof AppError) throw error
        throw storageError('The file could not be read.')
      }
    },
    async remove(key) {
      assertKey(key)
      const grid = bucket()
      try {
        const existing = await grid.find({ filename: key }).toArray()
        await Promise.all(existing.map((file) => grid.delete(file._id)))
      } catch (error) {
        if (error instanceof AppError) throw error
        throw storageError('The file could not be deleted.')
      }
    },
  }
}
