import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Brain, Download, FileText, ImagePlus, Sparkles } from 'lucide-react'
import DualPhotoFields from '../components/DualPhotoFields.jsx'
import Button from '../components/Button.jsx'
import SampleHeroVisual from '../components/SampleHeroVisual.jsx'
import GuidePreview from '../components/GuidePreview.jsx'
import { useUpload } from '../hooks/useUpload.js'
import { useAuth } from '../hooks/useAuth.js'
import { sampleGuide } from '../data/sampleGuide'
import { canGenerate } from '../utils/guideQuota'
import { signupUrl } from '../utils/afterAuthNavigate'

const steps = [
  {
    icon: ImagePlus,
    title: '1. Upload Two Photos',
    text: 'Add the unassembled parts and a photo of the assembled object.',
    tone: 'bg-mint text-brand',
  },
  {
    icon: Brain,
    title: '2. AI Analyzes Components',
    text: 'Our AI identifies parts and drafts step-by-step instructions.',
    tone: 'bg-[#ece7f8] text-[#6b5ea8]',
  },
  {
    icon: FileText,
    title: '3. Generate Illustrated Guide',
    text: 'View your illustrated guide with clear labels and arrows.',
    tone: 'bg-mint text-brand',
  },
  {
    icon: Download,
    title: '4. Download PNG or PDF',
    text: 'Save your guide as a PNG. PDF export is on Standard and Premium.',
    tone: 'bg-mint text-brand',
  },
]

export default function Home() {
  const upload = useUpload()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAuthenticated, ready } = useAuth()

  useEffect(() => {
    if (!location.hash) return
    const id = location.hash.replace('#', '')
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    }, 50)
    return () => window.clearTimeout(timer)
  }, [location])

  function handleGenerate() {
    if (!upload.isValid) {
      upload.setError('Please add both photos: unassembled parts and the assembled object.')
      return
    }
    if (ready && !isAuthenticated) {
      navigate(signupUrl('/generate'))
      return
    }
    if (!canGenerate({ user })) {
      navigate('/pricing')
      return
    }
    navigate('/generate', { state: { autoStart: true } })
  }

  return (
    <div>
      <section className="hero-glow overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-10 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:pb-20 lg:pt-12">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1 text-xs font-bold text-brand">
              <Sparkles size={14} aria-hidden="true" />
              AI-Powered Assembly Guides
            </span>
            <h1 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[56px]">
              Turn Two Photos into an{' '}
              <span className="text-brand">Assembly Guide</span>
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-muted sm:text-lg">
              Upload the unassembled parts and the finished object. AI uses both to draft a
              clear, step-by-step visual guide.
            </p>

            <div className="mt-8 w-full min-w-0 max-w-2xl">
              <DualPhotoFields
                upload={upload}
                footer={
                  <Button
                    icon={Sparkles}
                    className="w-full justify-center"
                    size="lg"
                    onClick={handleGenerate}
                    disabled={!upload.isValid}
                  >
                    Generate Assembly Guide
                  </Button>
                }
              />
              <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted">
                <span className="mt-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-mint text-[10px] font-bold text-brand">
                  ✓
                </span>
                Both photos are uploaded to generate a draft guide, stored privately, and
                expired after the retention period. Confirm every step before you assemble.
              </p>
            </div>
          </div>

          <SampleHeroVisual />
        </div>
      </section>

      <section id="how-it-works" className="relative overflow-hidden bg-ivory px-5 py-16 sm:px-6 sm:py-20">
        <svg
          className="pointer-events-none absolute bottom-8 right-10 hidden h-28 w-24 text-brand lg:block"
          viewBox="0 0 90 120"
          fill="none"
          aria-hidden="true"
        >
          <path d="M46 118c-8-22-6-38 2-58" stroke="#7D9A6A" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="58" cy="42" rx="16" ry="24" fill="#8FBF7A" />
          <ellipse cx="38" cy="50" rx="14" ry="22" fill="#6EA05F" />
          <ellipse cx="50" cy="28" rx="13" ry="18" fill="#A8D08D" />
        </svg>

        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">How It Works</h2>
          <p className="mt-3 text-muted">Get your visual guide in just a few simple steps.</p>
        </div>

        <ol className="relative mx-auto mt-12 grid max-w-5xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = step.icon
            return (
              <li key={step.title} className="relative text-center">
                {index < steps.length - 1 ? (
                  <span
                    className="pointer-events-none absolute left-[calc(50%+42px)] top-7 hidden h-px w-[calc(100%-84px)] bg-line lg:block"
                    aria-hidden="true"
                  />
                ) : null}
                <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${step.tone}`}>
                  <Icon size={22} aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-extrabold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{step.text}</p>
              </li>
            )
          })}
        </ol>

        <p className="mt-10 text-center font-hand text-2xl font-semibold text-ink/70">
          Real photos. Real instructions. No guesswork.
        </p>
      </section>

      <section id="examples" className="bg-ivory px-5 pb-20 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              See the guide you’ll receive
            </h2>
            <p className="mt-3 text-muted">
              This sample wooden-chair sheet shows the numbered panels, arrows, captions,
              and parts list SnapGuide is designed to produce.
            </p>
          </div>
          <GuidePreview guide={sampleGuide} />
        </div>
      </section>
    </div>
  )
}
