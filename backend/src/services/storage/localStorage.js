import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { AppError } from '../../utils/AppError.js'

const KEY_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,240}$/

function storageError(message) {
  return new AppError(message, {
    statusCode: 502,
    code: 'STORAGE_FAILURE',
    retryable: true,
  })
}

export function createLocalStorage(rootDir) {
  const root = path.resolve(rootDir)

  function resolveKey(key) {
    if (typeof key !== 'string' || !KEY_PATTERN.test(key) || key.includes('..')) {
      throw new AppError('Invalid storage key.', {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        retryable: false,
      })
    }
    const full = path.resolve(root, key)
    const relative = path.relative(root, full)
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new AppError('Invalid storage key.', {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        retryable: false,
      })
    }
    return full
  }

  return {
    kind: 'local',
    async put({ key, body, contentType }) {
      try {
        const full = resolveKey(key)
        await mkdir(path.dirname(full), { recursive: true })
        await writeFile(full, body)
        return { key, contentType }
      } catch (error) {
        if (error instanceof AppError) throw error
        throw storageError('The file could not be stored.')
      }
    },
    async get(key) {
      try {
        const full = resolveKey(key)
        return await readFile(full)
      } catch (error) {
        if (error instanceof AppError) throw error
        if (error.code === 'ENOENT') {
          throw new AppError('The requested file was not found.', {
            statusCode: 404,
            code: 'NOT_FOUND',
            retryable: false,
          })
        }
        throw storageError('The file could not be read.')
      }
    },
    async remove(key) {
      try {
        await unlink(resolveKey(key))
      } catch (error) {
        if (error instanceof AppError) throw error
        if (error.code !== 'ENOENT') throw storageError('The file could not be deleted.')
      }
    },
  }
}
