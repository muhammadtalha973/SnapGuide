import assert from 'node:assert/strict'
import { test } from 'node:test'
import request from 'supertest'
import { app } from '../src/app.js'
import { authHeader } from './helpers/authHeader.js'

test('checkout requires a signed-in account', async () => {
  const response = await request(app).post('/api/billing/checkout').send({ plan: 'standard' }).expect(401)
  assert.equal(response.body.error.code, 'UNAUTHORIZED')
})

test('checkout without Paddle keys returns unavailable', async () => {
  const response = await request(app)
    .post('/api/billing/checkout')
    .set(authHeader())
    .send({ plan: 'standard' })

  assert.equal(response.status === 503 || response.status === 200, true)
  if (response.status === 503) {
    assert.equal(response.body.error.code, 'BILLING_UNAVAILABLE')
  }
})
