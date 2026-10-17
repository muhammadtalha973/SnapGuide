import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { createGridFsStorage } from '../src/services/storage/gridfsStorage.js'
import { createLocalStorage } from '../src/services/storage/localStorage.js'
import { cleanupExpiredGuides } from '../src/services/cleanupService.js'
import { createGuide, resetGuideMemory } from '../src/services/guideRepository.js'
import { putObject, resetStorageAdapter } from '../src/services/storageService.js'

test('gridfs storage rejects bad keys and missing database', async () => {
  const storage = createGridFsStorage()
  await assert.rejects(() => storage.get('../secret.png'), (error) => error.code === 'VALIDATION_ERROR')
  await assert.rejects(() => storage.get('guides/a1/guide.png'), (error) => error.code === 'STORAGE_FAILURE')
})

test('local storage writes, reads, and rejects path traversal', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'snapguide-storage-'))
  const storage = createLocalStorage(root)
  await storage.put({ key: 'guides/a1/guide.png', body: Buffer.from('png-bytes'), contentType: 'image/png' })
  const read = await storage.get('guides/a1/guide.png')
  assert.equal(read.toString(), 'png-bytes')
  await assert.rejects(() => storage.get('../secret.png'), (error) => error.code === 'VALIDATION_ERROR')
  await storage.remove('guides/a1/guide.png')
  await rm(root, { recursive: true, force: true })
})

test('cleanupExpiredGuides deletes files and metadata', async () => {
  resetGuideMemory()
  resetStorageAdapter()
  const guide = await createGuide({
    ownerId: 'anon_testownerid1234',
    status: 'completed',
    originalImageKey: 'guides/cleanup/original.png',
    assembledImageKey: 'guides/cleanup/assembled.png',
    guideImageKey: 'guides/cleanup/guide.png',
    stepImageKeys: ['guides/cleanup/step-1.png'],
    expiresAt: new Date(Date.now() - 1000),
  })
  await putObject({ key: guide.guideImageKey, body: Buffer.from('guide'), contentType: 'image/png' })
  await putObject({ key: guide.stepImageKeys[0], body: Buffer.from('step'), contentType: 'image/png' })
  await putObject({ key: guide.originalImageKey, body: Buffer.from('orig'), contentType: 'image/png' })
  await putObject({ key: guide.assembledImageKey, body: Buffer.from('assembled'), contentType: 'image/png' })

  const result = await cleanupExpiredGuides()
  assert.equal(result.deleted, 1)
})
