import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import sharp from 'sharp'
import request from 'supertest'
import { AppError } from '../src/utils/AppError.js'
import { app } from '../src/app.js'
import { imageTransport } from '../src/services/imageGenerationService.js'
import { analyzeImage, visionTransport } from '../src/services/visionService.js'
import {
  insufficientAnalysis,
  sufficientAnalysis,
  unsafeAnalysis,
} from './fixtures/analysisFixtures.js'
import { authHeader } from './helpers/authHeader.js'

const originalComplete = visionTransport.complete
const originalEdit = imageTransport.edit

afterEach(() => {
  visionTransport.complete = originalComplete
  imageTransport.edit = originalEdit
})

async function pngFixture() {
  return sharp({
    create: { width: 96, height: 72, channels: 3, background: { r: 14, g: 138, b: 99 } },
  })
    .png()
    .toBuffer()
}

test('analyzeImage rejects payloads that do not match the schema', async () => {
  visionTransport.complete = async () => ({ objectName: 'Nope' })
  await assert.rejects(
    () =>
      analyzeImage(
        { buffer: Buffer.from('x'), mimeType: 'image/png' },
        { buffer: Buffer.from('y'), mimeType: 'image/png' },
      ),
    (error) => error.code === 'INVALID_AI_RESPONSE',
  )
})

test('generate composes illustrated steps when analysis is sufficient', async () => {
  visionTransport.complete = async () => sufficientAnalysis()
  imageTransport.edit = async () => pngFixture()
  const image = await pngFixture()
  const response = await request(app)
    .post('/api/guides/generate')
    .set(authHeader())
    .attach('partsImage', image, { filename: 'parts.png', contentType: 'image/png' })
    .attach('assembledImage', image, { filename: 'assembled.png', contentType: 'image/png' })
    .expect(200)

  assert.equal(response.body.success, true)
  assert.equal(response.body.status, 'completed')
  assert.equal(response.body.objectName, 'Flat-pack shelf')
  assert.equal(response.body.steps.length, 2)
  assert.match(response.body.guideImageUrl, /\/api\/guides\/.+\/assets\/guide\.png\?exp=/)
})

test('generate asks for more information instead of guessing', async () => {
  visionTransport.complete = async () => insufficientAnalysis()
  const image = await pngFixture()
  const response = await request(app)
    .post('/api/guides/generate')
    .set(authHeader())
    .attach('partsImage', image, { filename: 'unclear-parts.png', contentType: 'image/png' })
    .attach('assembledImage', image, { filename: 'unclear-assembled.png', contentType: 'image/png' })
    .expect(422)

  assert.equal(response.body.success, false)
  assert.equal(response.body.error.code, 'INSUFFICIENT_INFORMATION')
  assert.equal(response.body.error.retryable, true)
  assert.equal(Array.isArray(response.body.error.missingInformation), true)
})

test('generate rejects unsafe assembly tasks', async () => {
  visionTransport.complete = async () => unsafeAnalysis()
  const image = await pngFixture()
  const response = await request(app)
    .post('/api/guides/generate')
    .set(authHeader())
    .attach('partsImage', image, { filename: 'panel-parts.png', contentType: 'image/png' })
    .attach('assembledImage', image, { filename: 'panel-assembled.png', contentType: 'image/png' })
    .expect(400)

  assert.equal(response.body.error.code, 'UNSAFE_REQUEST')
  assert.equal(response.body.error.retryable, false)
})

test('generate does not substitute a demo chair guide when the provider fails', async () => {
  visionTransport.complete = async () => {
    throw new AppError('The vision service is unavailable. Please try again.', {
      statusCode: 502,
      code: 'AI_PROVIDER_FAILURE',
      retryable: true,
    })
  }
  const image = await pngFixture()
  const response = await request(app)
    .post('/api/guides/generate')
    .set(authHeader())
    .attach('partsImage', image, { filename: 'parts.png', contentType: 'image/png' })
    .attach('assembledImage', image, { filename: 'assembled.png', contentType: 'image/png' })
    .expect(502)

  const serialized = JSON.stringify(response.body).toLowerCase()
  assert.equal(response.body.error.code, 'AI_PROVIDER_FAILURE')
  assert.equal(serialized.includes('wooden chair'), false)
  assert.equal(serialized.includes('sample'), false)
  assert.equal(response.body.steps, undefined)
})
