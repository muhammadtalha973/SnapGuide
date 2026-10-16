import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evaluateAssemblyPlan, toPublicPlan } from '../src/services/assemblyPlanService.js'
import { visionAnalysisSchema } from '../src/validators/analysisSchema.js'
import {
  insufficientAnalysis,
  sufficientAnalysis,
  unsafeAnalysis,
} from './fixtures/analysisFixtures.js'

test('a supported plan proceeds when parts and steps are visible', () => {
  const parsed = visionAnalysisSchema.parse(sufficientAnalysis())
  const decision = evaluateAssemblyPlan(parsed)
  assert.equal(decision.ok, true)
})

test('a draft plan proceeds even when extra photos would help', () => {
  const parsed = visionAnalysisSchema.parse(
    sufficientAnalysis({
      evidenceSufficient: false,
      needsMoreInformation: true,
      confidence: 'low',
      clarificationMessage: 'A close-up of joints would help.',
    }),
  )
  const decision = evaluateAssemblyPlan(parsed)
  assert.equal(decision.ok, true)
})

test('high self-reported confidence is not enough without evidence', () => {
  const parsed = visionAnalysisSchema.parse(
    sufficientAnalysis({
      evidenceSufficient: false,
      needsMoreInformation: true,
      confidence: 'high',
      clarificationMessage: 'Hidden fasteners are not visible.',
      proposedSteps: [],
    }),
  )
  const decision = evaluateAssemblyPlan(parsed)
  assert.equal(decision.ok, false)
  assert.equal(decision.code, 'INSUFFICIENT_INFORMATION')
})

test('unclear objects are rejected instead of guessing', () => {
  const parsed = visionAnalysisSchema.parse(insufficientAnalysis())
  const decision = evaluateAssemblyPlan(parsed)
  assert.equal(decision.ok, false)
  assert.equal(decision.code, 'INSUFFICIENT_INFORMATION')
})

test('the public plan includes visible fasteners and keeps step detail', () => {
  const parsed = visionAnalysisSchema.parse(
    sufficientAnalysis({
      visibleFastenersAndTools: ['Wooden dowels', 'Bag of small screws'],
      proposedSteps: [
        ...sufficientAnalysis().proposedSteps,
        {
          number: 3,
          title: 'Install the visible drawer slides',
          instruction:
            'Align each metal drawer slide with the holes on the inside of the labeled side frames and fasten them with the visible screws. Do not invent extra mounting points.',
          evidenceSummary: 'Two metal slides sit on the cutting mat in the photo.',
          warnings: [],
        },
      ],
    }),
  )
  const plan = toPublicPlan(parsed)
  assert.equal(plan.parts.some((part) => part.name === 'Wooden dowels'), true)
  assert.equal(plan.steps.length >= 2, true)
  assert.match(plan.steps[0].instruction, /side panels/)
})

test('unsafe tasks are rejected', () => {
  const parsed = visionAnalysisSchema.parse(unsafeAnalysis())
  const decision = evaluateAssemblyPlan(parsed)
  assert.equal(decision.ok, false)
  assert.equal(decision.code, 'UNSAFE_REQUEST')
  assert.equal(decision.retryable, false)
})
