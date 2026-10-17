import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activePlan, billingEnvMatches, currentPaddleEnv } from '../src/services/planService.js'

test('sandbox billing ids are not treated as live entitlements', () => {
  const sandboxPaid = {
    plan: 'standard',
    paddleCustomerId: 'ctm_sandbox',
    paddleEnv: 'sandbox',
  }
  if (currentPaddleEnv() === 'sandbox') {
    assert.equal(billingEnvMatches(sandboxPaid), true)
    assert.equal(activePlan(sandboxPaid), 'standard')
  } else {
    assert.equal(billingEnvMatches(sandboxPaid), false)
    assert.equal(activePlan(sandboxPaid), 'free')
  }

  const livePaidOnSandboxProcess = {
    plan: 'premium',
    paddleCustomerId: 'ctm_live',
    paddleEnv: 'production',
  }
  if (currentPaddleEnv() === 'production') {
    assert.equal(activePlan(livePaidOnSandboxProcess), 'premium')
  } else {
    assert.equal(activePlan(livePaidOnSandboxProcess), 'free')
  }
})

test('legacy paid users without paddleEnv are treated as sandbox', () => {
  const legacy = { plan: 'standard', paddleCustomerId: 'ctm_old' }
  assert.equal(billingEnvMatches(legacy), currentPaddleEnv() === 'sandbox')
  assert.equal(activePlan(legacy), currentPaddleEnv() === 'sandbox' ? 'standard' : 'free')
})
