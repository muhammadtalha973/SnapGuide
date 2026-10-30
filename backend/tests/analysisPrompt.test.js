import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ANALYSIS_SYSTEM_PROMPT, buildAnalysisUserText } from '../src/prompts/analysisPrompt.js'

test('analysis prompts ask for labeled parts, hardware, and a real join sequence', () => {
  const user = buildAnalysisUserText(6)
  assert.match(ANALYSIS_SYSTEM_PROMPT, /part codes/)
  assert.match(ANALYSIS_SYSTEM_PROMPT, /TWO photographs/)
  assert.match(user, /Image 1/)
  assert.match(user, /Image 2/)
  assert.match(user, /visibleComponents/)
  assert.match(user, /3 to 6/)
  assert.match(user, /Do not spend a step on/)
  assert.match(user, /2 to 3 sentences/)
  assert.match(user, /evidenceSummary must say what you see/)
})
