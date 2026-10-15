import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GUIDE_STATUSES } from '../src/models/constants.js'
import { GenerationUsage } from '../src/models/GenerationUsage.js'
import { Guide } from '../src/models/Guide.js'
import { currentPeriod } from '../src/services/usageService.js'

test('Guide requires an owner and defaults to queued', async () => {
  const guide = new Guide({ ownerId: 'session-anon-1' })
  await guide.validate()

  assert.equal(guide.ownerId, 'session-anon-1')
  assert.equal(guide.status, 'queued')
  assert.equal(guide.mimeType, 'image/png')
  assert.equal(guide.expiresAt instanceof Date, true)
  assert.equal(Array.isArray(guide.steps), true)
})

test('Guide rejects an unknown status', async () => {
  const guide = new Guide({ ownerId: 'session-anon-1', status: 'demo' })
  await assert.rejects(() => guide.validate(), { name: 'ValidationError' })
})

test('Guide accepts every documented generation status', async () => {
  for (const status of GUIDE_STATUSES) {
    const guide = new Guide({
      ownerId: 'user-1',
      status,
      objectName: 'Wooden chair',
      steps: [
        {
          number: 1,
          title: 'Identify the parts',
          instruction: 'Lay out every visible component.',
        },
      ],
    })
    await guide.validate()
    assert.equal(guide.status, status)
  }
})

test('Guide rejects oversized step content', async () => {
  const guide = new Guide({
    ownerId: 'user-1',
    steps: [
      {
        number: 1,
        title: 'x'.repeat(161),
        instruction: 'Ok',
      },
    ],
  })
  await assert.rejects(() => guide.validate(), { name: 'ValidationError' })
})

test('GenerationUsage requires ownerId and a UTC date period', async () => {
  const usage = new GenerationUsage({
    ownerId: 'user-1',
    period: currentPeriod(new Date('2026-10-15T13:00:00.000Z')),
  })
  await usage.validate()
  assert.equal(usage.period, '2026-10-15')
  assert.equal(usage.successfulGenerations, 0)
  assert.equal(usage.failedGenerations, 0)
})

test('GenerationUsage rejects an invalid period', async () => {
  const usage = new GenerationUsage({ ownerId: 'user-1', period: 'October' })
  await assert.rejects(() => usage.validate(), { name: 'ValidationError' })
})

test('currentPeriod is a UTC calendar date', () => {
  assert.match(currentPeriod(new Date('2026-01-02T23:30:00.000Z')), /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(currentPeriod(new Date('2026-01-02T23:30:00.000Z')), '2026-01-02')
})
