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
import { authHeader } from './helpers/authHeader.js'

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
  const auth = authHeader()
  const created = await request(app)
    .post('/api/guides/generate')
    .set(auth)
    .attach('partsImage', image, { filename: 'parts.png', contentType: 'image/png' })
    .attach('assembledImage', image, { filename: 'assembled.png', contentType: 'image/png' })
    .expect(200)
  return { created, auth }
}

test('owner can fetch, export, and delete a guide; others cannot', async () => {
  const { created, auth } = await generateCompletedGuide()
  const { guideId, ownerId, guideImageUrl } = created.body
  assert.equal(typeof ownerId, 'string')
  assert.match(guideImageUrl, /\/api\/guides\/.+\/assets\/guide\.png\?exp=/)

  await request(app).get(`/api/guides/${guideId}`).expect(401)
  await request(app).get(`/api/guides/${guideId}`).set('X-Owner-Id', 'anon_otherownerid999').expect(401)
  await request(app).get(`/api/guides/${guideId}`).set(authHeader()).expect(404)

  const fetched = await request(app).get(`/api/guides/${guideId}`).set(auth).expect(200)
  assert.equal(fetched.body.objectName, 'Flat-pack shelf')
  assert.equal(fetched.body.guideImageUrl.includes('sig='), true)
  assert.match(fetched.body.partsImageUrl, /\/api\/guides\/.+\/assets\/original\.png\?exp=/)
  assert.match(fetched.body.assembledImageUrl, /\/api\/guides\/.+\/assets\/assembled\.png\?exp=/)
  await request(app).get(fetched.body.partsImageUrl).expect(200)
  await request(app).get(fetched.body.assembledImageUrl).expect(200)

  const png = await request(app)
    .get(`/api/guides/${guideId}/export?format=png`)
    .set(auth)
    .expect(200)
  assert.equal(png.headers['content-type'], 'image/png')

  const pdf = await request(app)
    .get(`/api/guides/${guideId}/export?format=pdf`)
    .set(auth)
    .expect(403)
  assert.equal(pdf.body.error.code, 'PLAN_LIMIT')

  const asset = await request(app).get(guideImageUrl).expect(200)
  assert.equal(asset.headers['content-type'], 'image/png')

  await request(app).delete(`/api/guides/${guideId}`).set(auth).expect(200)
  await request(app).get(`/api/guides/${guideId}`).set(auth).expect(404)
})

test('owner can list previous completed guides; others see none of them', async () => {
  const { created, auth } = await generateCompletedGuide()
  const { guideId, objectName } = created.body

  const unauthenticated = await request(app).get('/api/guides').expect(401)
  assert.equal(unauthenticated.body.error.code, 'UNAUTHORIZED')

  const headerOnly = await request(app).get('/api/guides').set('X-Owner-Id', created.body.ownerId).expect(401)
  assert.equal(headerOnly.body.error.code, 'UNAUTHORIZED')

  const other = await request(app).get('/api/guides').set(authHeader()).expect(200)
  assert.equal(other.body.guides.length, 0)

  const listed = await request(app).get('/api/guides').set(auth).expect(200)
  assert.equal(listed.body.guides.length, 1)
  assert.equal(listed.body.guides[0].guideId, guideId)
  assert.equal(listed.body.guides[0].objectName, objectName)
  assert.equal(listed.body.guides[0].status, 'completed')
  assert.match(listed.body.guides[0].thumbnailUrl, /\/api\/guides\/.+\/assets\/original\.png\?exp=/)
})

test('expired asset signatures are rejected', async () => {
  const { created } = await generateCompletedGuide()
  const url = new URL(created.body.guideImageUrl, 'http://127.0.0.1')
  url.searchParams.set('exp', '1')
  const response = await request(app).get(`${url.pathname}?${url.searchParams.toString()}`).expect(401)
  assert.equal(response.body.error.code, 'UNAUTHORIZED')
})
