import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { env } from '../config/env.js'
import { createLocalStorage } from './storage/localStorage.js'

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

let adapter

export function localStorageRoot() {
  const configured = env.STORAGE_LOCAL_DIR
  if (configured) return path.resolve(configured)
  return path.join(backendRoot, env.NODE_ENV === 'test' ? 'tmp/test-storage' : 'data/storage')
}

export async function getStorage() {
  if (adapter) return adapter

  if (env.STORAGE_PROVIDER === 's3') {
    const { createS3Storage } = await import('./storage/s3Storage.js')
    adapter = createS3Storage()
    return adapter
  }

  if (env.STORAGE_PROVIDER === 'gridfs') {
    const { createGridFsStorage } = await import('./storage/gridfsStorage.js')
    adapter = createGridFsStorage()
    return adapter
  }

  adapter = createLocalStorage(localStorageRoot())
  return adapter
}

export function resetStorageAdapter() {
  adapter = null
}

export async function putObject(args) {
  const storage = await getStorage()
  return storage.put(args)
}

export async function getObject(key) {
  const storage = await getStorage()
  return storage.get(key)
}

export async function deleteObject(key) {
  const storage = await getStorage()
  return storage.remove(key)
}

export async function deleteObjects(keys) {
  const unique = [...new Set(keys.filter(Boolean))]
  await Promise.all(unique.map((key) => deleteObject(key)))
}
