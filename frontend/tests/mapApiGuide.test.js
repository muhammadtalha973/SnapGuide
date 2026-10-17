import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mapApiGuide } from '../src/utils/mapApiGuide.js'

test('mapApiGuide maps a completed API payload into the preview shape', () => {
  const guide = mapApiGuide(
    {
      success: true,
      guideId: 'abc123',
      ownerId: 'anon_owner_token_here',
      status: 'completed',
      objectName: 'Flat-pack shelf',
      partsImageUrl: '/api/guides/abc123/assets/original.png?exp=1&sig=x',
      assembledImageUrl: '/api/guides/abc123/assets/assembled.png?exp=1&sig=x',
      guideImageUrl: '/api/guides/abc123/assets/guide.png?exp=1&sig=x',
      steps: [
        {
          number: 1,
          title: 'Lay out the panels',
          instruction: 'Place the boards on a clear surface.',
          imageUrl: '/api/guides/abc123/assets/step-1.png?exp=1&sig=x',
          warnings: ['Do not force joints.'],
        },
      ],
      parts: [{ name: 'Shelf board', quantity: 3 }],
      safetyNotes: ['Verify against the manufacturer’s instructions.'],
    },
    (path) => `http://localhost:4000${path}`,
  )

  assert.equal(guide.isSample, false)
  assert.equal(guide.title, 'Flat-pack shelf assembly guide')
  assert.equal(guide.steps[0].image, 'http://localhost:4000/api/guides/abc123/assets/step-1.png?exp=1&sig=x')
  assert.equal(guide.steps[0].warning, 'Do not force joints.')
  assert.equal(guide.parts[0].quantity, 3)
  assert.equal(guide.difficulty, 'AI draft')
  assert.equal(guide.partsImageUrl, 'http://localhost:4000/api/guides/abc123/assets/original.png?exp=1&sig=x')
  assert.equal(
    guide.assembledImageUrl,
    'http://localhost:4000/api/guides/abc123/assets/assembled.png?exp=1&sig=x',
  )
})
