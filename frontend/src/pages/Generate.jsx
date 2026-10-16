import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import DualPhotoFields from '../components/DualPhotoFields.jsx'
import Button from '../components/Button.jsx'
import LoadingStages from '../components/LoadingStages.jsx'
import { useUpload } from '../hooks/useUpload.js'
import { useAuth } from '../hooks/useAuth.js'
import { GENERATION_STAGES, generateAssemblyGuide } from '../services/generateFlow'
import { saveGeneratedGuide } from '../services/guideSession'
import { canGenerate } from '../utils/guideQuota'
import { signupUrl } from '../utils/afterAuthNavigate'

export default function Generate() {
  const upload = useUpload()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAuthenticated, ready } = useAuth()
  const autoStart =
    Boolean(location.state?.autoStart) &&
    ready &&
    isAuthenticated &&
    upload.isValid &&
    canGenerate({ user })
  const [running, setRunning] = useState(autoStart)
  const [stageIndex, setStageIndex] = useState(0)
  const [percent, setPercent] = useState(autoStart ? 8 : 0)
  const [generationError, setGenerationError] = useState('')

  useEffect(() => {
    if (!ready) return undefined
    if (!isAuthenticated) {
      navigate(signupUrl('/generate'), { replace: true })
      return
    }
    if (!canGenerate({ user })) {
      navigate('/pricing', { replace: true })
    }
  }, [ready, isAuthenticated, user, navigate])

  useEffect(() => {
    if (!autoStart) return undefined

    setRunning(true)
    const controller = new AbortController()

    generateAssemblyGuide({
      partsFile: upload.partsFile,
      assembledFile: upload.assembledFile,
      signal: controller.signal,
      onProgress: ({ stageIndex: nextIndex, percent: nextPercent }) => {
        setStageIndex(nextIndex)
        setPercent(nextPercent)
      },
    })
      .then((guide) => {
        saveGeneratedGuide(guide)
        navigate(guide.id ? `/guides/${guide.id}` : '/result', { replace: true })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          if (error.status === 401 || error.code === 'UNAUTHORIZED') {
            navigate(signupUrl('/generate'), { replace: true })
            return
          }
          if (error.code === 'GUIDE_LIMIT_REACHED') {
            navigate('/pricing', { replace: true })
            return
          }
          setGenerationError(error.message || 'Generation failed. Please try again.')
          setRunning(false)
        }
      })

    return () => controller.abort()
  }, [autoStart, navigate, upload.partsFile, upload.assembledFile])

  async function startGeneration() {
    if (!upload.isValid) {
      upload.setError('Please add both photos: unassembled parts and the assembled object.')
      return
    }

    if (!isAuthenticated) {
      navigate(signupUrl('/generate'))
      return
    }

    if (!canGenerate({ user })) {
      navigate('/pricing')
      return
    }

    setGenerationError('')
    setRunning(true)
    setStageIndex(0)
    setPercent(8)

    try {
      const guide = await generateAssemblyGuide({
        partsFile: upload.partsFile,
        assembledFile: upload.assembledFile,
        onProgress: ({ stageIndex: nextIndex, percent: nextPercent }) => {
          setStageIndex(nextIndex)
          setPercent(nextPercent)
        },
      })
      saveGeneratedGuide(guide)
      navigate(guide.id ? `/guides/${guide.id}` : '/result', { replace: true })
    } catch (error) {
      if (error.name !== 'AbortError') {
        if (error.status === 401 || error.code === 'UNAUTHORIZED') {
          navigate(signupUrl('/generate'), { replace: true })
          return
        }
        if (error.code === 'GUIDE_LIMIT_REACHED') {
          navigate('/pricing', { replace: true })
          return
        }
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
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-6 sm:py-16">
      <p className="text-sm font-semibold text-brand">Step 1 of 2</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
        Generate an assembly guide
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Confirm both photos, then start generation. SnapGuide uses the parts layout and the
        assembled object to draft the steps.
      </p>

      <div className="mt-8">
        <DualPhotoFields
          upload={upload}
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
