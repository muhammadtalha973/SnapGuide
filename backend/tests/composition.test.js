import assert from 'node:assert/strict'
import { test } from 'node:test'
import sharp from 'sharp'
import { composeGuide, GUIDE_PAGE_WIDTH, wrapText } from '../src/services/guideCompositionService.js'
import { sufficientAnalysis } from './fixtures/analysisFixtures.js'
import { toPublicPlan } from '../src/services/assemblyPlanService.js'

async function block(color) {
  return sharp({
    create: { width: 120, height: 90, channels: 3, background: color },
  })
    .png()
    .toBuffer()
}

test('wrapText keeps several lines of a long instruction', () => {
  const lines = wrapText(
    'Use the labeled wooden panels to construct the frame, connecting them with screws and dowels, then attach the X-shaped cross support.',
    44,
    5,
  )
  assert.equal(lines.length >= 3, true)
  assert.equal(lines.join(' ').includes('cross support'), true)
})

test('composeGuide produces a PNG sheet with programmatic captions', async () => {
  const plan = toPublicPlan(sufficientAnalysis())
  const illustrations = [
    { number: 1, buffer: await block({ r: 14, g: 138, b: 99 }), mimeType: 'image/png' },
    { number: 2, buffer: await block({ r: 20, g: 52, b: 60 }), mimeType: 'image/png' },
  ]

  const result = await composeGuide({
    objectName: plan.objectName,
    steps: plan.steps,
    parts: plan.parts,
    safetyNotes: plan.safetyNotes,
    illustrations,
  })

  assert.equal(result.mimeType, 'image/png')
  assert.equal(result.width, GUIDE_PAGE_WIDTH)
  assert.equal(result.height > 700, true)
  const metadata = await sharp(result.buffer).metadata()
  assert.equal(metadata.format, 'png')
  assert.equal(metadata.width, GUIDE_PAGE_WIDTH)
})

test('composeGuide fails instead of substituting demo artwork', async () => {
  const plan = toPublicPlan(sufficientAnalysis())
  await assert.rejects(
    () =>
      composeGuide({
        objectName: plan.objectName,
        steps: plan.steps,
        parts: plan.parts,
        safetyNotes: plan.safetyNotes,
        illustrations: [],
      }),
    (error) => error.code === 'IMAGE_GENERATION_FAILURE',
  )
})
