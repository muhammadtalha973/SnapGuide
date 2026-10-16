import assert from 'node:assert/strict'
import { test } from 'node:test'
import express from 'express'
import sharp from 'sharp'
import request from 'supertest'
import { app } from '../src/app.js'
import { createRateLimit } from '../src/middleware/rateLimit.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { inspectAndNormalize } from '../src/services/imageProcessingService.js'
import { imageTransport } from '../src/services/imageGenerationService.js'
import { visionTransport } from '../src/services/visionService.js'
import { sufficientAnalysis } from './fixtures/analysisFixtures.js'
import { authHeader } from './helpers/authHeader.js'

async function pngFixture({ width = 80, height = 80 } = {}) {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 14, g: 138, b: 99 },
    },
  })
    .png()
    .toBuffer()
}

test('POST /api/guides/generate rejects a missing session', async () => {
  const response = await request(app).post('/api/guides/generate').expect(401)
  assert.equal(response.body.success, false)
  assert.equal(response.body.error.code, 'UNAUTHORIZED')
})

test('POST /api/guides/generate rejects a missing image', async () => {
  const response = await request(app).post('/api/guides/generate').set(authHeader()).expect(400)
  assert.equal(response.body.success, false)
  assert.equal(response.body.error.code, 'MISSING_IMAGE')
  assert.equal(response.body.error.retryable, false)
})

test('POST /api/guides/generate rejects a parts photo without the assembled photo', async () => {
  const image = await pngFixture()
  const response = await request(app)
    .post('/api/guides/generate')
    .set(authHeader())
    .attach('partsImage', image, { filename: 'parts.png', contentType: 'image/png' })
    .expect(400)
  assert.equal(response.body.error.code, 'MISSING_IMAGE')
})

test('POST /api/guides/generate rejects the wrong field name', async () => {
  const image = await pngFixture()
  const response = await request(app)
    .post('/api/guides/generate')
    .set(authHeader())
    .attach('photo', image, { filename: 'chair.png', contentType: 'image/png' })
    .expect(400)
  assert.equal(response.body.error.code, 'MISSING_IMAGE')
})

test('POST /api/guides/generate rejects a non-image payload labeled as PNG', async () => {
  const response = await request(app)
    .post('/api/guides/generate')
    .set(authHeader())
    .attach('partsImage', Buffer.from('not-an-image'), { filename: 'parts.png', contentType: 'image/png' })
    .attach('assembledImage', Buffer.from('not-an-image'), { filename: 'assembled.png', contentType: 'image/png' })
    .expect(400)
  assert.equal(response.body.error.code, 'UNSUPPORTED_FILE_TYPE')
})

test('POST /api/guides/generate accepts a valid PNG and does not invent a guide', async () => {
  const previousVision = visionTransport.complete
  const previousImage = imageTransport.edit
  visionTransport.complete = async () => sufficientAnalysis()
  imageTransport.edit = async () => pngFixture({ width: 96, height: 72 })
  try {
    const image = await pngFixture({ width: 96, height: 72 })
    const response = await request(app)
      .post('/api/guides/generate')
      .set(authHeader())
      .attach('partsImage', image, { filename: 'parts.png', contentType: 'image/png' })
      .attach('assembledImage', image, { filename: 'assembled.png', contentType: 'image/png' })
      .expect(200)

    assert.equal(response.body.success, true)
    assert.equal(response.body.status, 'completed')
    assert.match(response.body.guideImageUrl, /\/api\/guides\/.+\/assets\/guide\.png\?exp=/)
    assert.notEqual(response.body.objectName, 'Wooden chair')
  } finally {
    visionTransport.complete = previousVision
    imageTransport.edit = previousImage
  }
})

test('inspectAndNormalize rejects oversized buffers', async () => {
  const image = await pngFixture()
  await assert.rejects(() => inspectAndNormalize(image, { maxBytes: 10 }), (error) => {
    assert.equal(error.code, 'FILE_TOO_LARGE')
    return true
  })
})

test('inspectAndNormalize rejects images above the pixel budget', async () => {
  const image = await pngFixture({ width: 80, height: 80 })
  await assert.rejects(() => inspectAndNormalize(image, { maxPixels: 100 }), (error) => {
    assert.equal(error.code, 'IMAGE_TOO_LARGE')
    return true
  })
})

test('inspectAndNormalize rejects a truncated PNG', async () => {
  const image = await pngFixture()
  await assert.rejects(() => inspectAndNormalize(image.subarray(0, 24)), (error) => {
    assert.equal(['INVALID_IMAGE', 'UNSUPPORTED_FILE_TYPE'].includes(error.code), true)
    return true
  })
})

test('rate limiter returns RATE_LIMIT_EXCEEDED after the max', async () => {
  const limited = express()
  limited.use(createRateLimit({ windowMs: 60_000, max: 1, skip: () => false }))
  limited.post('/hit', (req, res) => res.status(204).end())
  limited.use(errorHandler)

  await request(limited).post('/hit').expect(204)
  const blocked = await request(limited).post('/hit').expect(429)
  assert.equal(blocked.body.error.code, 'RATE_LIMIT_EXCEEDED')
  assert.equal(blocked.body.error.retryable, true)
})
