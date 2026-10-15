import { useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import GuidePreview from '../components/GuidePreview.jsx'
import GuideActions from '../components/GuideActions.jsx'
import SafeImage from '../components/SafeImage.jsx'
import { useUpload } from '../hooks/useUpload.js'
import { clearGeneratedGuide, loadGeneratedGuide } from '../services/guideSession'

export default function Result() {
  const upload = useUpload()
  const navigate = useNavigate()
  const exportRef = useRef(null)
  const guide = useMemo(() => loadGeneratedGuide(), [])

  useEffect(() => {
    if (!guide) navigate('/generate', { replace: true })
  }, [guide, navigate])

  function generateAnother() {
    clearGeneratedGuide()
    upload.clear()
    navigate('/')
  }

  if (!guide) return null

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-6 sm:py-14">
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
        />
      </div>

      {upload.previewUrl ? (
        <div className="mb-6 flex items-center gap-4 rounded-2xl border border-line bg-paper p-3">
          <SafeImage
            src={upload.previewUrl}
            alt="The photo you uploaded"
            className="h-16 w-16 rounded-xl object-cover"
          />
          <div>
            <p className="text-sm font-bold text-ink">Photo you provided</p>
            <p className="text-xs text-muted">
              {upload.file?.name || 'Uploaded photo'} — used as the reference for this draft.
            </p>
          </div>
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
