import assert from 'node:assert/strict'
import { test } from 'node:test'
import request from 'supertest'
import { app } from '../src/app.js'

test('GET /api/health returns a healthy payload', async () => {
  const response = await request(app).get('/api/health').expect(200)

  assert.equal(response.body.status, 'ok')
  assert.equal(response.body.service, 'snapguide-api')
  assert.equal(typeof response.body.timestamp, 'string')
  assert.equal(Number.isNaN(Date.parse(response.body.timestamp)), false)
  assert.equal(response.headers['x-request-id'] !== undefined, true)
})

test('GET /api/health does not leak environment secrets', async () => {
  const response = await request(app).get('/api/health').expect(200)
  const serialized = JSON.stringify(response.body).toLowerCase()

  assert.equal(serialized.includes('mongodb'), false)
  assert.equal(serialized.includes('api_key'), false)
  assert.equal(serialized.includes('apikey'), false)
  assert.equal(serialized.includes('secret'), false)
  assert.equal(serialized.includes('password'), false)
  assert.ok(!('env' in response.body))
  assert.ok(!('config' in response.body))
})

test('unknown routes return a structured 404', async () => {
  const response = await request(app).get('/api/missing').expect(404)

  assert.equal(response.body.success, false)
  assert.equal(response.body.error.code, 'NOT_FOUND')
  assert.equal(response.body.error.retryable, false)
})
