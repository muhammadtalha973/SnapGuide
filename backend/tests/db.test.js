import assert from 'node:assert/strict'
import { test } from 'node:test'
import { connectDb } from '../src/config/db.js'
import { AppError } from '../src/utils/AppError.js'

test('connectDb fails clearly when no URI is provided', async () => {
  await assert.rejects(
    () => connectDb(''),
    (error) => {
      assert.equal(error instanceof AppError, true)
      assert.equal(error.code, 'DATABASE_UNAVAILABLE')
      assert.equal(error.statusCode, 503)
      return true
    },
  )
})
