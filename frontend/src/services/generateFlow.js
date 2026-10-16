import { GENERATION_STAGES } from './mockGenerate'
import { generateGuide } from './api'

export { GENERATION_STAGES }

export async function generateAssemblyGuide({ partsFile, assembledFile, file, onProgress, signal }) {
  let stageIndex = 0
  onProgress?.({ stageIndex, percent: 8, estimated: true })

  const timer = setInterval(() => {
    stageIndex = Math.min(stageIndex + 1, GENERATION_STAGES.length - 1)
    const percent = Math.round(((stageIndex + 0.45) / GENERATION_STAGES.length) * 92)
    onProgress?.({ stageIndex, percent, estimated: true })
  }, 4000)

  try {
    const guide = await generateGuide(partsFile || file, assembledFile, { signal })
    onProgress?.({
      stageIndex: GENERATION_STAGES.length - 1,
      percent: 100,
      estimated: false,
    })
    return guide
  } finally {
    clearInterval(timer)
  }
}
