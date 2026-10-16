export const GENERATION_STAGES = [
  {
    id: 'analyze',
    label: 'Analyzing your photos',
    detail: 'Reading the parts layout and the assembled object.',
  },
  {
    id: 'identify',
    label: 'Identifying visible components',
    detail: 'Matching loose parts to the finished object.',
  },
  {
    id: 'illustrate',
    label: 'Preparing assembly illustrations',
    detail: 'Laying out panels, arrows, and short captions.',
  },
  {
    id: 'compose',
    label: 'Composing your guide',
    detail: 'Assembling the step-by-step instruction sheet.',
  },
]

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms)
    const onAbort = () => {
      window.clearTimeout(timer)
      reject(new DOMException('Generation cancelled', 'AbortError'))
    }
    if (signal?.aborted) {
      onAbort()
      return
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * DEMO ONLY.
 * Simulated progress for the frontend preview.
 * Replace this helper with real backend request status from generateGuide().
 */
export async function runMockGeneration({ onProgress, signal } = {}) {
  for (let index = 0; index < GENERATION_STAGES.length; index += 1) {
    if (signal?.aborted) {
      throw new DOMException('Generation cancelled', 'AbortError')
    }

    onProgress?.({
      stageIndex: index,
      stage: GENERATION_STAGES[index],
      percent: Math.round(((index + 0.35) / GENERATION_STAGES.length) * 100),
    })

    await wait(1050, signal)

    onProgress?.({
      stageIndex: index,
      stage: GENERATION_STAGES[index],
      percent: Math.round(((index + 1) / GENERATION_STAGES.length) * 100),
    })
  }

  await wait(450, signal)
}
