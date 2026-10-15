import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import sharp from 'sharp'
import request from 'supertest'
import { app } from '../src/app.js'
import { resetGuideMemory } from '../src/services/guideRepository.js'
import { imageTransport } from '../src/services/imageGenerationService.js'
import { resetStorageAdapter } from '../src/services/storageService.js'
import { visionTransport } from '../src/services/visionService.js'
import { sufficientAnalysis } from './fixtures/analysisFixtures.js'

const originalEdit = imageTransport.edit
const originalComplete = visionTransport.complete

afterEach(() => {
  imageTransport.edit = originalEdit
  visionTransport.complete = originalComplete
  resetGuideMemory()
  resetStorageAdapter()
})

async function pngFixture() {
  return sharp({
    create: { width: 96, height: 72, channels: 3, background: { r: 14, g: 138, b: 99 } },
  })
    .png()
    .toBuffer()
}

async function generateCompletedGuide() {
  visionTransport.complete = async () => sufficientAnalysis()
  imageTransport.edit = async () => pngFixture()
  const image = await pngFixture()
  return request(app)
    .post('/api/guides/generate')
    .attach('image', image, { filename: 'shelf.png', contentType: 'image/png' })
    .expect(200)
}

test('owner can fetch, export, and delete a guide; others cannot', async () => {
  const created = await generateCompletedGuide()
  const { guideId, ownerId, guideImageUrl } = created.body
  assert.equal(typeof ownerId, 'string')
  assert.match(guideImageUrl, /\/api\/guides\/.+\/assets\/guide\.png\?exp=/)

  await request(app).get(`/api/guides/${guideId}`).expect(404)
  await request(app).get(`/api/guides/${guideId}`).set('X-Owner-Id', 'anon_otherownerid999').expect(404)

  const fetched = await request(app).get(`/api/guides/${guideId}`).set('X-Owner-Id', ownerId).expect(200)
  assert.equal(fetched.body.objectName, 'Flat-pack shelf')
  assert.equal(fetched.body.guideImageUrl.includes('sig='), true)

  const png = await request(app)
    .get(`/api/guides/${guideId}/export?format=png`)
    .set('X-Owner-Id', ownerId)
    .expect(200)
  assert.equal(png.headers['content-type'], 'image/png')

  const pdf = await request(app)
    .get(`/api/guides/${guideId}/export?format=pdf`)
    .set('X-Owner-Id', ownerId)
    .expect(200)
  assert.equal(pdf.headers['content-type'], 'application/pdf')
  assert.equal(pdf.body.toString('utf8', 0, 4), '%PDF')

  const asset = await request(app).get(guideImageUrl).expect(200)
  assert.equal(asset.headers['content-type'], 'image/png')

  await request(app).delete(`/api/guides/${guideId}`).set('X-Owner-Id', ownerId).expect(200)
  await request(app).get(`/api/guides/${guideId}`).set('X-Owner-Id', ownerId).expect(404)
})

test('expired asset signatures are rejected', async () => {
  const created = await generateCompletedGuide()
  const url = new URL(created.body.guideImageUrl, 'http://127.0.0.1')
  url.searchParams.set('exp', '1')
  const response = await request(app).get(`${url.pathname}?${url.searchParams.toString()}`).expect(401)
  assert.equal(response.body.error.code, 'UNAUTHORIZED')
})
