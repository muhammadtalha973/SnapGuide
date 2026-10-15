import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evaluateAssemblyPlan } from '../src/services/assemblyPlanService.js'
import { visionAnalysisSchema } from '../src/validators/analysisSchema.js'
import {
  insufficientAnalysis,
  sufficientAnalysis,
  unsafeAnalysis,
} from './fixtures/analysisFixtures.js'

test('a supported plan proceeds only when evidence is sufficient', () => {
  const parsed = visionAnalysisSchema.parse(sufficientAnalysis())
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

test('unsafe tasks are rejected', () => {
  const parsed = visionAnalysisSchema.parse(unsafeAnalysis())
  const decision = evaluateAssemblyPlan(parsed)
  assert.equal(decision.ok, false)
  assert.equal(decision.code, 'UNSAFE_REQUEST')
  assert.equal(decision.retryable, false)
})
