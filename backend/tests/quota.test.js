import assert from 'node:assert/strict'
import { test } from 'node:test'
import { quotaPayload } from '../src/services/usageService.js'

test('each account has one generation and zero remaining after it is used', () => {
  assert.deepEqual(quotaPayload(0), {
    guidesUsed: 0,
    guidesLimit: 1,
    remainingGenerations: 1,
  })
  assert.deepEqual(quotaPayload(1), {
    guidesUsed: 1,
    guidesLimit: 1,
    remainingGenerations: 0,
  })
  assert.deepEqual(quotaPayload(1, 8), {
    guidesUsed: 1,
    guidesLimit: 8,
    remainingGenerations: 7,
  })
})
