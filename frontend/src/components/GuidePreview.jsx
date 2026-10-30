import { forwardRef, useState } from 'react'
import { Check } from 'lucide-react'
import GuideStepCard from './GuideStepCard.jsx'
import GuideStepLightbox from './GuideStepLightbox.jsx'
import PartsList from './PartsList.jsx'
import { SAMPLE_GUIDE_NOTICE } from '../data/sampleGuide'

const GuidePreview = forwardRef(function GuidePreview(
  { guide, compact = false, showSampleLabel = false },
  ref,
) {
  const [openStep, setOpenStep] = useState(null)
  const generated = !guide.isSample && !compact
  const gridClass = compact
    ? 'grid-cols-2 gap-3 lg:grid-cols-3'
    : guide.isSample
      ? 'grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3'
      : 'grid-cols-1 gap-5'

  return (
    <article
      ref={ref}
      className="w-full max-w-full overflow-hidden rounded-2xl border border-[rgb(20_52_60_/_0.08)] bg-[#ffffff] shadow-[0_24px_50px_-28px_rgb(20_52_60_/_0.35)] sm:rounded-[28px]"
      style={{
        backgroundColor: '#ffffff',
        color: '#14343c',
        fontFamily: 'Manrope, ui-sans-serif, system-ui, sans-serif',
      }}
    >
      {showSampleLabel ? (
        <p className="border-b border-[#e4dfd6] bg-[#f3faf6] px-4 py-2.5 text-center text-[11px] font-semibold leading-5 text-[#0b6e4f] sm:px-5 sm:text-xs sm:leading-5">
          {SAMPLE_GUIDE_NOTICE}
        </p>
      ) : null}

      <div className={compact ? 'p-3 sm:p-5' : generated ? 'p-4 sm:p-6 lg:p-8' : 'p-4 sm:p-6 lg:p-7'}>
        {generated ? null : (
        <header className="mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2
              className={`font-extrabold tracking-tight ${compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'}`}
            >
              {guide.title}
            </h2>
            <p className={`mt-1 text-muted ${compact ? 'text-[11px] sm:text-xs' : 'text-sm'}`}>
              {guide.subtitle}
            </p>
          </div>
          <span className="w-fit shrink-0 rounded-full bg-mint px-3 py-1 text-xs font-bold text-brand">
            {guide.difficulty} · {guide.steps.length} Steps
          </span>
        </header>
        )}

        {generated ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {guide.steps.map((step) => (
              <GuideStepCard
                key={step.number}
                step={step}
                originalIllustration
                onOpen={setOpenStep}
              />
            ))}
          </div>
        ) : (
          <div className={`grid ${gridClass}`}>
            {guide.steps.map((step) => (
              <GuideStepCard
                key={step.number}
                step={step}
                compact={compact}
                onOpen={setOpenStep}
              />
            ))}
            <PartsList parts={guide.parts} compact={compact} />
          </div>
        )}

        {generated ? null : (
        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-mint-soft px-3 py-3 sm:mt-5 sm:items-center">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-white sm:mt-0">
            <Check size={14} aria-hidden="true" />
          </span>
          <p className={`font-semibold text-ink ${compact ? 'text-xs' : 'text-sm'}`}>
            {guide.completionNote}
          </p>
        </div>
        )}
      </div>
      {openStep ? (
        <GuideStepLightbox step={openStep} onClose={() => setOpenStep(null)} />
      ) : null}
    </article>
  )
})

export default GuidePreview
