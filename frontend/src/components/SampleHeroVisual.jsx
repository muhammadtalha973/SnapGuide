import GuidePreview from './GuidePreview.jsx'
import SafeImage from './SafeImage.jsx'
import { sampleGuide } from '../data/sampleGuide'

export default function SampleHeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-full lg:h-[620px] lg:max-w-[560px]">
      <div className="relative z-10 mx-auto w-[min(100%,210px)] overflow-hidden rounded-2xl border border-white bg-paper p-2 shadow-xl max-lg:-rotate-2 lg:absolute lg:left-0 lg:top-10 lg:-rotate-6">
        <SafeImage
          src={sampleGuide.sourcePhoto}
          alt={sampleGuide.sourcePhotoAlt}
          className="aspect-[4/3] w-full rounded-xl object-cover"
        />
      </div>

      <p className="mt-4 text-center font-hand text-2xl font-semibold text-ink/70 lg:hidden">
        From this… to this!
      </p>

      <svg
        className="pointer-events-none absolute left-[170px] top-[18px] hidden h-24 w-28 text-brand-light lg:block"
        viewBox="0 0 120 90"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 70C28 28 68 16 108 34"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path d="M96 22l16 14-18 2" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <p className="absolute bottom-[46%] left-[8%] hidden rotate-[-12deg] font-hand text-[26px] font-semibold text-ink/70 lg:block">
        From this… to this!
      </p>

      <svg
        className="pointer-events-none absolute bottom-[38%] left-[38%] hidden h-16 w-20 text-brand-light lg:block"
        viewBox="0 0 90 70"
        fill="none"
        aria-hidden="true"
      >
        <path d="M8 18C22 42 48 58 82 52" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M68 42l16 12-20 2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <div className="relative mt-5 w-full lg:absolute lg:right-0 lg:top-0 lg:mt-0 lg:w-[82%] lg:rotate-[2.5deg]">
        <span className="absolute -right-2 -top-5 hidden font-hand text-3xl text-brand lg:block" aria-hidden="true">
          ✦
        </span>
        <GuidePreview guide={sampleGuide} compact />
      </div>
    </div>
  )
}
