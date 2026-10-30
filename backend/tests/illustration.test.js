import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import sharp from 'sharp'
import request from 'supertest'
import { app } from '../src/app.js'
import { AppError } from '../src/utils/AppError.js'
import { generateStepIllustrations, imageTransport } from '../src/services/imageGenerationService.js'
import { visionTransport } from '../src/services/visionService.js'
import { sufficientAnalysis } from './fixtures/analysisFixtures.js'
import { authHeader } from './helpers/authHeader.js'
import { buildIllustrationPrompt } from '../src/prompts/illustrationPrompt.js'

const originalEdit = imageTransport.edit
const originalComplete = visionTransport.complete

afterEach(() => {
  imageTransport.edit = originalEdit
  visionTransport.complete = originalComplete
})

async function pngFixture() {
  return sharp({
    create: { width: 96, height: 72, channels: 3, background: { r: 14, g: 138, b: 99 } },
  })
    .png()
    .toBuffer()
}

test('illustration prompts forbid invented hardware', () => {
  const analysis = sufficientAnalysis()
  const prompt = buildIllustrationPrompt({
    objectName: analysis.objectName,
    step: analysis.proposedSteps[0],
    totalSteps: 2,
    components: analysis.visibleComponents,
  })
  assert.match(prompt, /Do not add unsupported components/)
  assert.match(prompt, /without relying on small embedded text/)
  assert.match(prompt, /do not draw the fully assembled object/i)
})

test('generateStepIllustrations uses only the two real photos as references', async () => {
  const calls = []
  imageTransport.edit = async ({ images, prompt }) => {
    calls.push({ count: images.length, prompt })
    return pngFixture()
  }

  const analysis = sufficientAnalysis()
  const photo = { buffer: await pngFixture(), mimeType: 'image/png' }
  const result = await generateStepIllustrations({
    partsImage: photo,
    assembledImage: photo,
    analysis,
    steps: analysis.proposedSteps,
  })

  assert.equal(result.length, 2)
  assert.equal(calls[0].count, 2)
  assert.equal(calls[1].count, 2)
  assert.match(calls[0].prompt, /Step 1 of 2/)
  assert.match(calls[1].prompt, /Already joined after earlier steps/)
})

test('generate returns a composed guide image when analysis and illustrations succeed', async () => {
  visionTransport.complete = async () => sufficientAnalysis()
  imageTransport.edit = async () => pngFixture()

  const response = await request(app)
    .post('/api/guides/generate')
    .set(authHeader())
    .attach('partsImage', await pngFixture(), { filename: 'parts.png', contentType: 'image/png' })
    .attach('assembledImage', await pngFixture(), { filename: 'assembled.png', contentType: 'image/png' })
    .expect(200)

  assert.equal(response.body.success, true)
  assert.equal(response.body.status, 'completed')
  assert.match(response.body.guideImageUrl, /\/api\/guides\/.+\/assets\/guide\.png\?exp=/)
  assert.match(response.body.partsImageUrl, /\/api\/guides\/.+\/assets\/original\.png\?exp=/)
  assert.match(response.body.assembledImageUrl, /\/api\/guides\/.+\/assets\/assembled\.png\?exp=/)
  assert.match(response.body.steps[0].imageUrl, /\/api\/guides\/.+\/assets\/step-1\.png\?exp=/)
  assert.equal(typeof response.body.ownerId, 'string')
  assert.equal(response.body.objectName, 'Flat-pack shelf')
})

test('generate does not fall back to the sample chair when illustration fails', async () => {
  visionTransport.complete = async () => sufficientAnalysis()
  imageTransport.edit = async () => {
    throw new AppError('Step illustrations could not be generated. Please try again.', {
      statusCode: 502,
      code: 'IMAGE_GENERATION_FAILURE',
      retryable: true,
    })
  }

  const response = await request(app)
    .post('/api/guides/generate')
    .set(authHeader())
    .attach('partsImage', await pngFixture(), { filename: 'parts.png', contentType: 'image/png' })
    .attach('assembledImage', await pngFixture(), { filename: 'assembled.png', contentType: 'image/png' })
    .expect(502)

  const serialized = JSON.stringify(response.body).toLowerCase()
  assert.equal(response.body.error.code, 'IMAGE_GENERATION_FAILURE')
  assert.equal(response.body.guideImageUrl, undefined)
  assert.equal(serialized.includes('wooden chair'), false)
})
