import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import ImageUploader from '../components/ImageUploader.jsx'
import Button from '../components/Button.jsx'
import LoadingStages from '../components/LoadingStages.jsx'
import { useUpload } from '../hooks/useUpload.js'
import { GENERATION_STAGES, generateAssemblyGuide } from '../services/generateFlow'
import { saveGeneratedGuide } from '../services/guideSession'

export default function Generate() {
  const upload = useUpload()
  const navigate = useNavigate()
  const location = useLocation()
  const autoStart = Boolean(location.state?.autoStart) && upload.isValid
  const [running, setRunning] = useState(autoStart)
  const [stageIndex, setStageIndex] = useState(0)
  const [percent, setPercent] = useState(autoStart ? 8 : 0)
  const [generationError, setGenerationError] = useState('')

  useEffect(() => {
    if (!autoStart) return undefined

    const controller = new AbortController()

    generateAssemblyGuide({
      file: upload.file,
      signal: controller.signal,
      onProgress: ({ stageIndex: nextIndex, percent: nextPercent }) => {
        setStageIndex(nextIndex)
        setPercent(nextPercent)
      },
    })
      .then((guide) => {
        saveGeneratedGuide(guide)
        navigate('/result', { replace: true })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setGenerationError(error.message || 'Generation failed. Please try again.')
          setRunning(false)
        }
      })

    return () => controller.abort()
  }, [autoStart, navigate, upload.file])

  async function startGeneration() {
    if (!upload.isValid) {
      upload.setError('Please add a photo before generating a guide.')
      return
    }

    const controller = new AbortController()
    setGenerationError('')
    setRunning(true)
    setStageIndex(0)
    setPercent(8)

    try {
      const guide = await generateAssemblyGuide({
        file: upload.file,
        signal: controller.signal,
        onProgress: ({ stageIndex: nextIndex, percent: nextPercent }) => {
          setStageIndex(nextIndex)
          setPercent(nextPercent)
        },
      })
      saveGeneratedGuide(guide)
      navigate('/result', { replace: true })
    } catch (error) {
      if (error.name !== 'AbortError') {
        setGenerationError(error.message || 'Generation failed. Please try again.')
        setRunning(false)
      }
    }
  }

  if (running) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 sm:px-6 sm:py-24">
        <LoadingStages stages={GENERATION_STAGES} stageIndex={stageIndex} percent={percent} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-12 sm:px-6 sm:py-16">
      <p className="text-sm font-semibold text-brand">Step 1 of 2</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
        Generate an assembly guide
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Confirm the photo below, then start generation. SnapGuide will analyze the visible
        parts and return a draft illustrated guide.
      </p>

      <div className="mt-8">
        <ImageUploader
          file={upload.file}
          previewUrl={upload.previewUrl}
          error={upload.error}
          onSelectList={upload.selectFromList}
          onRemove={upload.clear}
          footer={
            <Button
              icon={Sparkles}
              className="w-full justify-center"
              size="lg"
              onClick={startGeneration}
              disabled={!upload.isValid}
            >
              Generate Assembly Guide
            </Button>
          }
        />
      </div>
      {generationError ? (
        <p role="alert" className="mt-4 text-sm font-medium text-coral">
          {generationError}
        </p>
      ) : null}
    </div>
  )
}
