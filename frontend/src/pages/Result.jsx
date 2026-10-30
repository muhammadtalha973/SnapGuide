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
        <div className="animate-pulse rounded-[28px] border border-line bg-paper p-8">
          <div className="h-4 w-24 rounded-full bg-mint" />
          <div className="mt-4 h-8 w-2/3 rounded-full bg-ivory-deep" />
          <div className="mt-3 h-4 w-full max-w-xl rounded-full bg-ivory-deep" />
          <p className="mt-8 text-sm text-muted">Loading your assembly guide…</p>
        </div>
      </div>
    )
  }

  const partsSrc = upload.partsPreviewUrl || guide.partsImageUrl
  const assembledSrc = upload.assembledPreviewUrl || guide.assembledImageUrl

  return (
    <div className="hero-glow">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-brand">Your result</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {guide.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              {guide.subtitle} Confirm every step against the real object before you assemble.
            </p>
            <p className="mt-3 text-xs font-bold uppercase tracking-[0.14em] text-muted">
              {guide.difficulty} · {guide.steps.length} steps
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

        {partsSrc || assembledSrc ? (
          <div className="mb-6 grid gap-3 sm:grid-cols-2">
            {partsSrc ? (
              <figure className="overflow-hidden rounded-2xl border border-line bg-paper">
                <SafeImage
                  src={partsSrc}
                  alt="Unassembled parts you uploaded"
                  className="h-28 w-full object-cover sm:h-32"
                />
                <figcaption className="px-3 py-2 text-xs font-semibold text-ink">Unassembled parts</figcaption>
              </figure>
            ) : null}
            {assembledSrc ? (
              <figure className="overflow-hidden rounded-2xl border border-line bg-paper">
                <SafeImage
                  src={assembledSrc}
                  alt="Assembled object you uploaded"
                  className="h-28 w-full object-cover sm:h-32"
                />
                <figcaption className="px-3 py-2 text-xs font-semibold text-ink">Assembled object</figcaption>
              </figure>
            ) : null}
          </div>
        ) : null}

        <aside className="mb-6 flex gap-3 rounded-2xl border border-[rgb(14_138_99_/_0.16)] bg-mint-soft p-4">
          <ShieldAlert className="mt-0.5 shrink-0 text-brand" size={20} aria-hidden="true" />
          <p className="text-sm leading-6 text-muted">{guide.safetyNotice}</p>
        </aside>

        <GuidePreview ref={exportRef} guide={guide} />
      </div>
    </div>
  )
}
