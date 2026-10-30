import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import GuidePreview from '../components/GuidePreview.jsx'
import GuideActions from '../components/GuideActions.jsx'
import SafeImage from '../components/SafeImage.jsx'
import { useUpload } from '../hooks/useUpload.js'
import { useAuth } from '../hooks/useAuth.js'
import { fetchGuide } from '../services/api.js'
import { clearGeneratedGuide, loadGeneratedGuide, saveGeneratedGuide } from '../services/guideSession'
import { loginUrl } from '../utils/afterAuthNavigate'
import { canGenerate } from '../utils/guideQuota'

export default function Result() {
  const { id } = useParams()
  const upload = useUpload()
  const navigate = useNavigate()
  const { user, ready, isAuthenticated } = useAuth()
  const exportRef = useRef(null)
  const [guide, setGuide] = useState(() => (id ? null : loadGeneratedGuide()))
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (!id) {
      if (!loadGeneratedGuide()) navigate('/guides', { replace: true })
      return undefined
    }

    if (!ready) return undefined
    if (!isAuthenticated) {
      navigate(loginUrl(`/guides/${id}`), { replace: true })
      return undefined
    }

    let cancelled = false
    setLoadError('')
    const cached = loadGeneratedGuide()
    if (cached?.id !== id) setGuide(null)

    fetchGuide(id)
      .then((next) => {
        if (cancelled) return
        saveGeneratedGuide(next)
        setGuide(next)
      })
      .catch((error) => {
        if (cancelled) return
        setLoadError(error.message || 'This guide could not be loaded.')
      })

    return () => {
      cancelled = true
    }
  }, [id, isAuthenticated, navigate, ready])

  function generateAnother() {
    if (!canGenerate({ user })) {
      navigate('/pricing')
      return
    }
    clearGeneratedGuide()
    upload.clear()
    navigate('/')
  }

  function handleDeleted() {
    clearGeneratedGuide()
    navigate('/guides', { replace: true })
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 sm:px-6">
        <p className="text-sm font-semibold text-brand">Previous guides</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">Guide not found</h1>
        <p className="mt-4 text-sm leading-6 text-muted">{loadError}</p>
      </div>
    )
  }

  if (!guide) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-14">
        <p className="text-sm text-muted">Loading your assembly guide…</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand">Your result</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Your Assembly Guide
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            This is an AI draft from your photo. It is not a substitute for the manufacturer’s
            instructions. Confirm every step before you assemble.
          </p>
        </div>
        <GuideActions
          targetRef={exportRef}
          guideId={guide.id}
          onGenerateAnother={generateAnother}
          onDeleted={handleDeleted}
          canGenerateAnother={canGenerate({ user })}
        />
      </div>

      {upload.partsPreviewUrl ||
      upload.assembledPreviewUrl ||
      guide.partsImageUrl ||
      guide.assembledImageUrl ? (
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {upload.partsPreviewUrl || guide.partsImageUrl ? (
            <div className="flex items-center gap-4 rounded-2xl border border-line bg-paper p-3">
              <SafeImage
                src={upload.partsPreviewUrl || guide.partsImageUrl}
                alt="Unassembled parts you uploaded"
                className="h-16 w-16 rounded-xl object-cover"
              />
              <div>
                <p className="text-sm font-bold text-ink">Unassembled parts</p>
                <p className="text-xs text-muted">{upload.partsFile?.name || 'Your parts photo'}</p>
              </div>
            </div>
          ) : null}
          {upload.assembledPreviewUrl || guide.assembledImageUrl ? (
            <div className="flex items-center gap-4 rounded-2xl border border-line bg-paper p-3">
              <SafeImage
                src={upload.assembledPreviewUrl || guide.assembledImageUrl}
                alt="Assembled object you uploaded"
                className="h-16 w-16 rounded-xl object-cover"
              />
              <div>
                <p className="text-sm font-bold text-ink">Assembled object</p>
                <p className="text-xs text-muted">{upload.assembledFile?.name || 'Your assembled photo'}</p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <GuidePreview ref={exportRef} guide={guide} />

      <aside className="mt-8 flex gap-3 rounded-2xl border border-line bg-paper p-4">
        <ShieldAlert className="mt-0.5 shrink-0 text-brand" size={20} aria-hidden="true" />
        <p className="text-sm leading-6 text-muted">{guide.safetyNotice}</p>
      </aside>
    </div>
  )
}
